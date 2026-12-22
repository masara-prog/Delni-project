-- =====================================================================
-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (delni_data_for_khansa_2026-12-21.sql, delni_malls_restaurants_2026-12-22.sql), 2026-12-22 23:16
-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2026-12-30.sql (or php artisan migrate), then run this file in SSMS on DelniDB.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.
-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.
-- Tables: beaches 15, hotels 20, restaurants_cafes 1, beach_features 67, beach_photos 63, hotel_amenities 92, hotel_photos 96, notifications 29, restaurant_photos 5, support_messages 22.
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

-- ---- beaches (15 rows)
PRINT N'beaches';
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222211751-576')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222211751-576', N'BW BEACH', N'مصراتة', N'رملي', N'أجواء رايقة تفاصيل مميزة ومكان يخليك تعيش اللحظة بكل راحة', N'https://maps.app.goo.gl/pYL6fUkrDUA9Zz51A', N'نشط', '2026-12-22T21:17:52.580', 15.00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222211751-576]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222214518-738')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222214518-738', N'شواطئ مصراتة', N'مصراتة', N'رملي', N'استمتعوا بأجواء البحر الساحرة في مصايف تاجوراء، حيث الشواطئ الجميلة والمياه الصافية وأوقات الاستجمام الممتعة للعائلة والأصدقاء', N'https://maps.app.goo.gl/n7jmXJKQ1ckb6fKp8', N'نشط', '2026-12-22T21:45:19.000', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222214518-738]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222215046-748')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222215046-748', N'شاطئ هافانا العائلي', N'طرابلس', N'رملي', N'نرحب بكم بكل حب، حيث الراحة، والهدوء، وجمال الأجواء العائلية.', N'https://maps.app.goo.gl/NSgu9to3ewMpUp2C9', N'نشط', '2026-12-22T21:50:47.300', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222215046-748]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222215831-972')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222215831-972', N'شاطئ تليل  صبراته', N'صبراتة', N'رملي', N'استمتعوا بسحر مصايف صبراتة – تليل، حيث زرقة البحر وجمال الشواطئ والأجواء الهادئة، لتعيشوا أجمل لحظات الاستجمام والمتعة مع العائلة والأصدقاء', N'https://maps.app.goo.gl/kmCeVYRNaNpfPUiR8', N'نشط', '2026-12-22T21:58:32.397', 5.00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222215831-972]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222220315-580')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222220315-580', N'شاطى تولين', N'صبراتة', N'خليج', N'صبراتة تليل.. حيث يلتقي سحر البحر بمتعة الاستجمام، لتصنع أجمل ذكريات الصيف', N'https://maps.app.goo.gl/wDYFz1kntzibHLaHA', N'نشط', '2026-12-22T22:03:15.450', 30.00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222220315-580]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222221714-472')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222221714-472', N'شاطئ باركو', N'الخمس', N'صخري', N'شاطئ باكو لبدة.. وجهتك للاستمتاع بجمال البحر', N'https://maps.app.goo.gl/hPu4wLLDNMzdoTNT6', N'نشط', '2026-12-22T22:17:15.490', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222221714-472]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222231609-173')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222231609-173', N'شواطئ سوسه', N'سوسة', N'صخري', N'سوسة.. سحر الطبيعة وعذوبة البحر', N'https://maps.app.goo.gl/ksj4RG2xVQGwHs9i6', N'نشط', '2026-12-22T23:16:09.260', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222231609-173]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222232437-507')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222232437-507', N'شواطى راس لانوف', N'رأس لانوف', N'صخري', NULL, NULL, N'نشط', '2026-12-22T23:24:38.400', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222232437-507]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222233400-768')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222233400-768', N'بحيرات برك نوطا', N'سوسة', N'بحيرة', N'الساحل الغربي لمدينة سوسة', N'https://maps.app.goo.gl/tD4NFeQ8D4ny8vog6', N'نشط', '2026-12-22T23:34:01.413', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222233400-768]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222233905-973')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222233905-973', N'بحيرة قبر عون', N'أوباري', N'بحيرة صحراوية', N'بحيرة قبر عون.. واحة ساحرة وسط الصحراء، حيث تلتقي روعة الطبيعة بسحر المغامرة', N'https://maps.app.goo.gl/ntNBesTrhycvY9To9', N'نشط', '2026-12-22T23:39:05.497', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222233905-973]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222235124-756')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222235124-756', N'بحيرة (الطرونة الحمراء)', N'أوباري', N'بحيرة صحراوية', N'حيرة الطرونة الحمراء.. تحفة طبيعية بلونها الأحمر الساحر، وسط رمال الصحراء الليبية', N'https://maps.app.goo.gl/rTpNnb6TVM6HCte46', N'نشط', '2026-12-22T23:51:24.537', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222235124-756]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222235446-196')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222235446-196', N'واحة بزيمة', N'الكفرة', N'واحة', N'جنة خضراء وسط الصحراء، تتألق بأشجار النخيل والبحيرات والمناظر الطبيعية الساحرة، لتمنحك تجربة لا تُنسى', N'https://maps.app.goo.gl/YTBxWB4zRPwcrNuy8', N'نشط', '2026-12-22T23:54:47.957', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222235446-196]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261222235855-800')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261222235855-800', N'بحيرات إيسين', N'غات', N'بحيرة صحراوية', N'سحر الطبيعة وسط الصحراء، مياه خلابة وكثبان رملية تمنحك تجربة استكشاف ومغامرة لا تُنسى', N'https://maps.app.goo.gl/4qu9PyMFB2My9zum9', N'نشط', '2026-12-22T23:58:55.537', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261222235855-800]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261223001225-386')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261223001225-386', N'شاطىء العرعار', N'مصراتة', N'رملي', N'شاطىء العرعار من أنقى شواطئ البحر المتوسط و ليبيا', N'https://maps.app.goo.gl/CUKeSmpmtwyPdB5t5', N'نشط', '2026-12-23T00:12:25.540', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261223001225-386]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beaches] WHERE [beach_id] = N'BCH-261223001700-700')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beaches] ([beach_id], [beach_name], [city], [beach_type], [description], [google_maps_url], [status], [created_at], [entry_fee]) VALUES (N'BCH-261223001700-700', N'شاطئ بحر جبرون', N'الخمس', N'خليج', N'شبه مغلق لايهيج بحره في الصيف ابدا ومياهه ليست عميقة مناسب للاطفال والعائلات ورماله بيضاء نقية، وهو عبارة من مصب وادي جبرون يقع بين البحر والجبل والغابة', N'https://maps.app.goo.gl/qhy2goGWQB8egLdHA', N'نشط', '2026-12-23T00:17:00.597', .00);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beaches [BCH-261223001700-700]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotels (20 rows)
PRINT N'hotels';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-1', N'العمران للشقق الفندقية', N'مصراتة', '0910442111', 4, N'نشط', N'apartment', N'https://maps.app.goo.gl/sBZz1VaFYgfQPd7P9', N'جناح رجال أعمال • شقق بغرف زوجية.
خدمة عالية وخصوصية تامة', N'استقبال 24 ساعة', 6, '20261222', '20271231', '2026-12-22T02:12:42.519');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'fla-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('fla-2', N'هوم بلازا للشقق الفندقية', N'مصراتة', '0911983343', 2, N'نشط', N'apartment', N'https://maps.app.goo.gl/4zrn8cxfnVWSD7fR8', N'إذا كنت تبحث عن إقامة فاخرة وخدمة راقية في قلب مصراته، فإن فندق هوم بلازا هو خيارك الأمثل', N'استقبال 24 ساعة', 2, '20261222', '20270430', '2026-12-22T02:34:04.270');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [fla-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-1', N'Seapool Resort', N'الخمس', '0920559222', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/NXyRcW9FWmLjz9at8', N'منتجع حوض البحر حيث الرفاهية والاستجمام والهدوء لك ولأفراد اسرتك', N'دخول 14:00 · مغادرة 12:00', 4, '20261221', '20271231', '2026-12-21T23:27:25.757');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-10')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-10', N'فندق الحسنين الكبير-ALhasanin Grand Hotel', N'الخمس', '0921185249', 3, N'نشط', N'hotel', N'https://maps.app.goo.gl/pfYxrVpQQNvyKnH58', N'فندق الحسنين الكبير… اختيارك الأمثل للهدوء والاستجمام', N'دخول 14:00 · مغادرة 12:00', 10, '20261222', '20271231', '2026-12-22T03:59:20.012');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-10]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-12')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-12', N'فندق المتوسط - سرت', N'سرت', '0936272097', 4, N'نشط', N'hotel', N'https://maps.app.goo.gl/vDrhTs5e9xbjtFCi8', N'فندق المتوسط .حيث تلتقي رفاهية الإقامة بسحر الضيافة نمنحكم تجربة إقامة مميزة لأن راحتكم تستحق الأفضل', N'دخول 14:00 · مغادرة 12:00', 4, '20261222', '20261231', '2026-12-22T04:21:38.924');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-13')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-13', N'فندق دار غدامس', N'غدامس', '0913653663', 4, N'نشط', N'hotel', NULL, N'فندق دار غدامس روعة المكان والزمان', N'دخول 15:00 · مغادرة 11:00', 5, '20261222', '20271231', '2026-12-22T04:32:52.228');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-14')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-14', N'منتجع فنار صبراتة السياحي', N'صبراتة', '0922126203', 3, N'نشط', N'resort', N'https://maps.app.goo.gl/c98G6LVnjycMtXQ46', N'Light House Restort Sabratha', N'دخول 14:00 · مغادرة 12:00', 4, '20261222', '20271231', '2026-12-22T04:39:58.682');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-15')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-15', N'قرية ڤيرونا السياحية', N'زوارة', '0919585000', 4, N'نشط', N'resort', NULL, N'قرية فيرونا بزوارة خيارك المثالي لقضاء اجازة الصي', N'دخول 14:00 · مغادرة 12:00', 5, '20261222', '20271231', '2026-12-22T04:48:34.105');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-16')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-16', N'La Vida Resort & Beach Club', N'زوارة', '0938888878', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/jPtkUv5NfaGcNoka6', N'اوصل إلى آخر نقطة من الاسترخاء والراحة في منتجع لاڤيدا', N'دخول 15:00 · مغادرة 11:00', 5, '20261222', '20271231', '2026-12-22T05:03:10.226');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-17')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-17', N'BW resort', N'مصراتة', '0941115111', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/YRXq37k17DcnsdKS9', N'منتجع سياحي بمواصفات ومعاير دولية يقدم خدمات فندقية سياحية علي شاطئ مدينة مصراتة المميز', N'دخول 14:00 · مغادرة 12:00', 4, '20261222', '20271231', '2026-12-22T21:25:55.335');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-18')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-18', N'فندق قولدن بلو - Golden Blue Hotel', N'مصراتة', '0913215399', 3, N'نشط', N'hotel', N'https://maps.app.goo.gl/ZEvBp6Ko4cfyW6AS9', N'خامة وإقامة مميزة في قلب مصراتة', N'استقبال 24 ساعة', 4, '20261222', '20270630', '2026-12-22T21:31:42.046');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-2', N'قرية حدائق غنيمة', N'الخمس', '0913340202', 4, N'نشط', N'resort', N'https://maps.app.goo.gl/bj8MdHtAz2SbzLA3A', N'حدائق غنيمة… هنا تبدأ لحظات الراحة الحقيقة', N'دخول 14:00 · مغادرة 12:00', 5, '20261221', '20271231', '2026-12-21T23:41:55.840');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-3', N'منتجع غنيمة السياحي', N'الخمس', '0945000453', 5, N'نشط', N'resort', N'https://maps.app.goo.gl/xUmTNYLaacFeKfEq9', N'مز للهدوء و النقاء', N'دخول 14:00 · مغادرة 12:00', 4, '20261221', '20271231', '2026-12-21T23:51:15.795');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-4', N'فندق الفخامة LUxuRy', N'مصراتة', '0934440064', 4, N'نشط', N'hotel', N'https://maps.app.goo.gl/oDJPHnLvtZ7GUW3R9', N'ندق فاخر ومطعم بإطلالة بانورامية على البحر 🌊
حيث الرفاهية تلتقي بالذوق الرفيع ✨
لمن يبحث عن تجربة لا تُنسى… في مصراتة', N'دخول 14:00 · مغادرة 12:00', 10, '20261222', '20271231', '2026-12-22T01:54:49.504');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-5', N'فندق باب الشرق', N'مصراتة', '0923338969', 3, N'نشط', N'hotel', N'https://maps.app.goo.gl/Eh1LWRxXMWXq3NSb8', N'فندق باب الشرق يوفر غرفًا فندقية وأجنحة مريحة بأجواء هادئة، مع إفطار صباحي، مواقف سيارات، وإنترنت مجاني، بالإضافة إلى موقع مميز قريب من أهم المرافق والخدمات في مدينة مصراتة، لتجربة إقامة تجمع بين الراحة والجودة.', N'استقبال 24 ساعة', 12, '20261222', '20271231', '2026-12-22T02:00:18.055');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-6')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-6', N'فندق الماسة 2', N'مصراتة', '0913423000', 4, N'نشط', N'hotel', NULL, N'فندق الماسة 2… حيث تلتقي الراحة بالفخامة', N'دخول 14:00 · مغادرة 12:00', 8, '20261222', '20271231', '2026-12-22T02:08:12.986');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-7')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-7', N'فندق المدينة', N'مصراتة', '0920647903', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/uzzYAfTTsBUgZdTZ7', N'فندق مدينة متواجدين لخدمتكم 24 ساعة على مدار اليوم، مع مقهى مميز وجو رايق يكمّل حلاوة قعدتكم', N'استقبال 24 ساعة', 5, '20261222', '20270630', '2026-12-22T02:18:44.946');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-8')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-8', N'فندق التاج TAJ Hotel', N'مصراتة', '0913307979', 2, N'نشط', N'hotel', N'https://maps.app.goo.gl/BnZsv5yaRetdAmy39', N'فندق التاج - مصراتة يرحب بالنزلاء الكرام متمنين اقامة رائعة للجميع', N'دخول 14:00 · مغادرة 12:00', 4, '20261222', '20270630', '2026-12-22T02:27:44.122');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hot-9')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hot-9', N'منتجع الأمان السياحي - Aman Tourist Resort', N'مصراتة', '0916600031', 4, N'نشط', N'hotel', NULL, N'من جولة بحرية إلى أضواء المساء…ولكل وقت في منتجع الأمان طابعه', N'دخول 14:00 · مغادرة 12:00', 4, '20261222', '20271231', '2026-12-22T02:42:13.315');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hot-9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotels] WHERE [hotel_id] = 'hte-11')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotels] ([hotel_id], [hotel_name], [city], [phone_number], [star_rating], [partnership_status], [property_type], [google_maps_url], [description], [working_hours], [discount_percentage], [contract_start_date], [contract_end_date], [created_at]) VALUES ('hte-11', N'فندق توليب', N'الخمس', '0942108580', 3, N'نشط', N'hotel', N'https://maps.app.goo.gl/zca8rSuQJhZT2QZGA', N'فنـدق توليب حيث الراحة و الهـدوء مع حُلـه مميـزه من الخدمات الفريـدة و المتكاملة', N'دخول 15:00 · مغادرة 11:00', 5, '20261222', '20271231', '2026-12-22T04:12:11.262');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotels [hte-11]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurants_cafes (1 rows)
PRINT N'restaurants_cafes';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-41')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-41', N'مطعم الكهف شحات', N'مأكولات شعبية وتراثية', N'شحات', '0918477003', N'طريق شحات سوسه بعد مقر الدعم المركزي شحات', N'https://maps.app.goo.gl/sCaMwh3La9TXv8X59', 4, '20261222', '20271231', N'نشط', '2026-12-22T23:21:02.313');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-41]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- beach_features (67 rows)
PRINT N'beach_features';
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'مطاعم قريبة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'مطاعم قريبة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/مطاعم قريبة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'مظلات وكراسي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'مظلات وكراسي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/مظلات وكراسي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'موقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'موقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/موقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222211751-576' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222211751-576', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222211751-576/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'مطاعم قريبة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'مطاعم قريبة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/مطاعم قريبة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'مظلات وكراسي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'مظلات وكراسي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/مظلات وكراسي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222214518-738' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222214518-738', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222214518-738/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'مطاعم قريبة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'مطاعم قريبة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/مطاعم قريبة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'مظلات وكراسي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'مظلات وكراسي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/مظلات وكراسي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215046-748' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215046-748', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215046-748/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'غوص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'غوص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/غوص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'مظلات وكراسي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'مظلات وكراسي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/مظلات وكراسي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'موقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'موقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/موقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222215831-972' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222215831-972', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222215831-972/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222220315-580' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222220315-580', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222220315-580/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222220315-580' AND [feature] = N'مظلات وكراسي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222220315-580', N'مظلات وكراسي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222220315-580/مظلات وكراسي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222220315-580' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222220315-580', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222220315-580/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222220315-580' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222220315-580', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222220315-580/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222221714-472' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222221714-472', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222221714-472/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222221714-472' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222221714-472', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222221714-472/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222231609-173' AND [feature] = N'صيد')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222231609-173', N'صيد');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222231609-173/صيد]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222231609-173' AND [feature] = N'مطاعم قريبة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222231609-173', N'مطاعم قريبة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222231609-173/مطاعم قريبة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222231609-173' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222231609-173', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222231609-173/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222232437-507' AND [feature] = N'إطلالة أثرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222232437-507', N'إطلالة أثرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222232437-507/إطلالة أثرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222232437-507' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222232437-507', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222232437-507/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222232437-507' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222232437-507', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222232437-507/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233400-768' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233400-768', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233400-768/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233400-768' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233400-768', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233400-768/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233400-768' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233400-768', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233400-768/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233905-973' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233905-973', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233905-973/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233905-973' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233905-973', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233905-973/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222233905-973' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222233905-973', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222233905-973/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235124-756' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235124-756', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235124-756/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235124-756' AND [feature] = N'تزلج على الرمال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235124-756', N'تزلج على الرمال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235124-756/تزلج على الرمال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235124-756' AND [feature] = N'رحلات سفاري')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235124-756', N'رحلات سفاري');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235124-756/رحلات سفاري]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235124-756' AND [feature] = N'كثبان رملية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235124-756', N'كثبان رملية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235124-756/كثبان رملية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235124-756' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235124-756', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235124-756/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235446-196' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235446-196', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235446-196/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235446-196' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235446-196', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235446-196/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235446-196' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235446-196', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235446-196/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235446-196' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235446-196', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235446-196/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235446-196' AND [feature] = N'نخيل')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235446-196', N'نخيل');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235446-196/نخيل]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235855-800' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235855-800', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235855-800/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235855-800' AND [feature] = N'تزلج على الرمال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235855-800', N'تزلج على الرمال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235855-800/تزلج على الرمال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235855-800' AND [feature] = N'رحلات سفاري')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235855-800', N'رحلات سفاري');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235855-800/رحلات سفاري]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235855-800' AND [feature] = N'كثبان رملية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235855-800', N'كثبان رملية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235855-800/كثبان رملية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261222235855-800' AND [feature] = N'نخيل')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261222235855-800', N'نخيل');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261222235855-800/نخيل]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001225-386' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001225-386', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001225-386/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001225-386' AND [feature] = N'مطاعم قريبة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001225-386', N'مطاعم قريبة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001225-386/مطاعم قريبة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001225-386' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001225-386', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001225-386/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001700-700' AND [feature] = N'تخييم')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001700-700', N'تخييم');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001700-700/تخييم]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001700-700' AND [feature] = N'سباحة آمنة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001700-700', N'سباحة آمنة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001700-700/سباحة آمنة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001700-700' AND [feature] = N'مناسب للعائلات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001700-700', N'مناسب للعائلات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001700-700/مناسب للعائلات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001700-700' AND [feature] = N'موقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001700-700', N'موقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001700-700/موقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_features] WHERE [beach_id] = N'BCH-261223001700-700' AND [feature] = N'مياه صافية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_features] ([beach_id], [feature]) VALUES (N'BCH-261223001700-700', N'مياه صافية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_features [BCH-261223001700-700/مياه صافية]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- beach_photos (63 rows)
PRINT N'beach_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222211751-576' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222211751-576', 1, N'/uploads/beaches/beach-BCH-261222211751-576-1-1797967072134.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222211751-576/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222211751-576' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222211751-576', 2, N'/uploads/beaches/beach-BCH-261222211751-576-2-1797967072157.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222211751-576/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222211751-576' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222211751-576', 3, N'/uploads/beaches/beach-BCH-261222211751-576-3-1797967072232.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222211751-576/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222211751-576' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222211751-576', 4, N'/uploads/beaches/beach-BCH-261222211751-576-4-1797967072326.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222211751-576/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222211751-576' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222211751-576', 5, N'/uploads/beaches/beach-BCH-261222211751-576-5-1797967072488.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222211751-576/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222214518-738' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222214518-738', 1, N'/uploads/beaches/beach-BCH-261222214518-738-1-1797968718530.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222214518-738/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222214518-738' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222214518-738', 2, N'/uploads/beaches/beach-BCH-261222214518-738-2-1797968718554.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222214518-738/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222214518-738' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222214518-738', 3, N'/uploads/beaches/beach-BCH-261222214518-738-3-1797968718700.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222214518-738/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222214518-738' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222214518-738', 4, N'/uploads/beaches/beach-BCH-261222214518-738-4-1797968718848.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222214518-738/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222214518-738' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222214518-738', 5, N'/uploads/beaches/beach-BCH-261222214518-738-5-1797968718995.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222214518-738/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215046-748' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215046-748', 1, N'/uploads/beaches/beach-BCH-261222215046-748-1-1797969046332.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215046-748/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215046-748' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215046-748', 2, N'/uploads/beaches/beach-BCH-261222215046-748-2-1797969046534.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215046-748/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215046-748' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215046-748', 3, N'/uploads/beaches/beach-BCH-261222215046-748-3-1797969046745.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215046-748/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215046-748' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215046-748', 4, N'/uploads/beaches/beach-BCH-261222215046-748-4-1797969047180.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215046-748/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215046-748' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215046-748', 5, N'/uploads/beaches/beach-BCH-261222215046-748-5-1797969047299.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215046-748/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215831-972' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215831-972', 1, N'/uploads/beaches/beach-BCH-261222215831-972-1-1797969511612.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215831-972/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215831-972' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215831-972', 2, N'/uploads/beaches/beach-BCH-261222215831-972-2-1797969511751.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215831-972/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215831-972' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215831-972', 3, N'/uploads/beaches/beach-BCH-261222215831-972-3-1797969511967.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215831-972/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215831-972' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215831-972', 4, N'/uploads/beaches/beach-BCH-261222215831-972-4-1797969512186.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215831-972/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222215831-972' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222215831-972', 5, N'/uploads/beaches/beach-BCH-261222215831-972-5-1797969512394.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222215831-972/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222220315-580' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222220315-580', 1, N'/uploads/beaches/beach-BCH-261222220315-580-1-1797969795224.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222220315-580/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222220315-580' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222220315-580', 2, N'/uploads/beaches/beach-BCH-261222220315-580-2-1797969795300.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222220315-580/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222220315-580' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222220315-580', 3, N'/uploads/beaches/beach-BCH-261222220315-580-3-1797969795336.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222220315-580/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222220315-580' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222220315-580', 4, N'/uploads/beaches/beach-BCH-261222220315-580-4-1797969795368.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222220315-580/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222220315-580' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222220315-580', 5, N'/uploads/beaches/beach-BCH-261222220315-580-5-1797969795446.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222220315-580/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222221714-472' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222221714-472', 1, N'/uploads/beaches/beach-BCH-261222221714-472-1-1797970634939.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222221714-472/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222221714-472' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222221714-472', 2, N'/uploads/beaches/beach-BCH-261222221714-472-2-1797970635123.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222221714-472/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222221714-472' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222221714-472', 3, N'/uploads/beaches/beach-BCH-261222221714-472-3-1797970635309.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222221714-472/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222221714-472' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222221714-472', 4, N'/uploads/beaches/beach-BCH-261222221714-472-4-1797970635486.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222221714-472/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222231609-173' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222231609-173', 1, N'/uploads/beaches/beach-BCH-261222231609-173-1-1797974169144.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222231609-173/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222231609-173' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222231609-173', 2, N'/uploads/beaches/beach-BCH-261222231609-173-2-1797974169178.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222231609-173/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222231609-173' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222231609-173', 3, N'/uploads/beaches/beach-BCH-261222231609-173-3-1797974169203.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222231609-173/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222231609-173' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222231609-173', 4, N'/uploads/beaches/beach-BCH-261222231609-173-4-1797974169231.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222231609-173/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222231609-173' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222231609-173', 5, N'/uploads/beaches/beach-BCH-261222231609-173-5-1797974169257.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222231609-173/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222232437-507' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222232437-507', 1, N'/uploads/beaches/beach-BCH-261222232437-507-1-1797974678003.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222232437-507/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222232437-507' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222232437-507', 2, N'/uploads/beaches/beach-BCH-261222232437-507-2-1797974678038.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222232437-507/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222232437-507' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222232437-507', 3, N'/uploads/beaches/beach-BCH-261222232437-507-3-1797974678228.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222232437-507/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222232437-507' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222232437-507', 4, N'/uploads/beaches/beach-BCH-261222232437-507-4-1797974678398.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222232437-507/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233400-768' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233400-768', 1, N'/uploads/beaches/beach-BCH-261222233400-768-1-1797975241042.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233400-768/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233400-768' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233400-768', 2, N'/uploads/beaches/beach-BCH-261222233400-768-2-1797975241209.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233400-768/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233400-768' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233400-768', 3, N'/uploads/beaches/beach-BCH-261222233400-768-3-1797975241366.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233400-768/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233400-768' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233400-768', 4, N'/uploads/beaches/beach-BCH-261222233400-768-4-1797975241408.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233400-768/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233905-973' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233905-973', 1, N'/uploads/beaches/beach-BCH-261222233905-973-1-1797975545357.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233905-973/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233905-973' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233905-973', 2, N'/uploads/beaches/beach-BCH-261222233905-973-2-1797975545397.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233905-973/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233905-973' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233905-973', 3, N'/uploads/beaches/beach-BCH-261222233905-973-3-1797975545445.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233905-973/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222233905-973' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222233905-973', 4, N'/uploads/beaches/beach-BCH-261222233905-973-4-1797975545491.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222233905-973/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235124-756' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235124-756', 1, N'/uploads/beaches/beach-BCH-261222235124-756-1-1797976284417.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235124-756/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235124-756' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235124-756', 2, N'/uploads/beaches/beach-BCH-261222235124-756-2-1797976284459.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235124-756/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235124-756' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235124-756', 3, N'/uploads/beaches/beach-BCH-261222235124-756-3-1797976284532.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235124-756/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235446-196' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235446-196', 1, N'/uploads/beaches/beach-BCH-261222235446-196-1-1797976487193.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235446-196/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235446-196' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235446-196', 2, N'/uploads/beaches/beach-BCH-261222235446-196-2-1797976487576.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235446-196/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235446-196' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235446-196', 3, N'/uploads/beaches/beach-BCH-261222235446-196-3-1797976487953.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235446-196/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235855-800' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235855-800', 1, N'/uploads/beaches/beach-BCH-261222235855-800-1-1797976735469.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235855-800/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235855-800' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235855-800', 2, N'/uploads/beaches/beach-BCH-261222235855-800-2-1797976735497.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235855-800/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261222235855-800' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261222235855-800', 3, N'/uploads/beaches/beach-BCH-261222235855-800-3-1797976735532.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261222235855-800/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001225-386' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001225-386', 1, N'/uploads/beaches/beach-BCH-261223001225-386-1-1797977545367.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001225-386/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001225-386' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001225-386', 2, N'/uploads/beaches/beach-BCH-261223001225-386-2-1797977545449.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001225-386/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001225-386' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001225-386', 3, N'/uploads/beaches/beach-BCH-261223001225-386-3-1797977545537.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001225-386/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001700-700' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001700-700', 1, N'/uploads/beaches/beach-BCH-261223001700-700-1-1797977820227.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001700-700/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001700-700' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001700-700', 2, N'/uploads/beaches/beach-BCH-261223001700-700-2-1797977820312.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001700-700/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001700-700' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001700-700', 3, N'/uploads/beaches/beach-BCH-261223001700-700-3-1797977820402.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001700-700/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001700-700' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001700-700', 4, N'/uploads/beaches/beach-BCH-261223001700-700-4-1797977820499.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001700-700/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[beach_photos] WHERE [beach_id] = N'BCH-261223001700-700' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[beach_photos] ([beach_id], [photo_order], [photo_url]) VALUES (N'BCH-261223001700-700', 5, N'/uploads/beaches/beach-BCH-261223001700-700-5-1797977820593.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped beach_photos [BCH-261223001700-700/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_amenities (92 rows)
PRINT N'hotel_amenities';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-1' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-1', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-1/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-1' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-1', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-1/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-2' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-2', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-2/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'fla-2' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('fla-2', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [fla-2/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-1' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-1', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-1/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-10' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-10', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-10/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-12' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-12', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-12/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-12' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-12', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-12/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-12' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-12', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-12/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-12' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-12', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-12/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-13' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-13', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-13/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-13' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-13', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-13/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-13' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-13', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-13/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-14' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-14', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-14/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-14' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-14', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-14/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-14' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-14', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-14/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-14' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-14', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-14/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-15' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-15', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-15/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-15' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-15', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-15/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-15' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-15', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-15/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-15' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-15', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-15/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-16' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-16', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-16/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-17' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-17', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-17/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-17' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-17', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-17/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-17' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-17', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-17/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-17' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-17', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-17/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-18' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-18', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-18/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-18' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-18', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-18/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-18' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-18', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-18/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-2' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-2', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-2/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-3' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-3', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-3/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-4' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-4', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-4/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-4' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-4', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-4/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-4' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-4', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-4/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-4' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-4', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-4/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-4' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-4', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-4/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-6' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-6', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-6/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-7' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-7', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-7/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-7' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-7', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-7/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-8' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-8', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-8/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-8' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-8', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-8/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-8' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-8', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-8/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-8' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-8', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-8/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'إطلالة بحرية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'إطلالة بحرية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/إطلالة بحرية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'شاطئ خاص')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'شاطئ خاص');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/شاطئ خاص]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'صالة رياضية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'صالة رياضية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/صالة رياضية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'مسبح')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'مسبح');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/مسبح]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hot-9' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hot-9', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hot-9/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hte-11' AND [amenity] = N'خدمة غرف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hte-11', N'خدمة غرف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hte-11/خدمة غرف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hte-11' AND [amenity] = N'مطعم فاخر')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hte-11', N'مطعم فاخر');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hte-11/مطعم فاخر]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hte-11' AND [amenity] = N'موقف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hte-11', N'موقف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hte-11/موقف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_amenities] WHERE [hotel_id] = 'hte-11' AND [amenity] = N'واي فاي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_amenities] ([hotel_id], [amenity]) VALUES ('hte-11', N'واي فاي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_amenities [hte-11/واي فاي]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- hotel_photos (96 rows)
PRINT N'hotel_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-1' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-1', 1, N'/uploads/hotels/hotel-fla-1-1-1797898361497.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-1/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-1' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-1', 2, N'/uploads/hotels/hotel-fla-1-2-1797898361814.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-1/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-1' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-1', 3, N'/uploads/hotels/hotel-fla-1-3-1797898361949.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-1/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-1' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-1', 4, N'/uploads/hotels/hotel-fla-1-4-1797898362328.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-1/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-1' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-1', 5, N'/uploads/hotels/hotel-fla-1-5-1797898362506.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-1/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-2' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-2', 1, N'/uploads/hotels/hotel-fla-2-1-1797899643829.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-2/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-2' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-2', 2, N'/uploads/hotels/hotel-fla-2-2-1797899643907.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-2/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-2' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-2', 3, N'/uploads/hotels/hotel-fla-2-3-1797899644078.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-2/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'fla-2' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('fla-2', 4, N'/uploads/hotels/hotel-fla-2-4-1797899644258.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [fla-2/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-1' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-1', 1, N'/uploads/hotels/hotel-hot-1-1-1797888445757.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-1/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-1' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-1', 2, N'/uploads/hotels/hotel-hot-1-2-1797888445928.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-1/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-1' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-1', 3, N'/uploads/hotels/hotel-hot-1-3-1797888446202.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-1/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-1' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-1', 4, N'/uploads/hotels/hotel-hot-1-4-1797888446473.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-1/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-1' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-1', 5, N'/uploads/hotels/hotel-hot-1-5-1797888446545.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-1/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-10' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-10', 1, N'/uploads/hotels/hotel-hot-10-1-1797904759418.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-10/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-10' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-10', 2, N'/uploads/hotels/hotel-hot-10-2-1797904759520.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-10/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-10' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-10', 3, N'/uploads/hotels/hotel-hot-10-3-1797904759729.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-10/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-10' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-10', 4, N'/uploads/hotels/hotel-hot-10-4-1797904759849.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-10/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-10' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-10', 5, N'/uploads/hotels/hotel-hot-10-5-1797904759930.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-10/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-12' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-12', 1, N'/uploads/hotels/hotel-hot-12-1-1797906098421.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-12/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-12' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-12', 2, N'/uploads/hotels/hotel-hot-12-2-1797906098524.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-12/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-12' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-12', 3, N'/uploads/hotels/hotel-hot-12-3-1797906098646.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-12/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-12' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-12', 4, N'/uploads/hotels/hotel-hot-12-4-1797906098768.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-12/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-12' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-12', 5, N'/uploads/hotels/hotel-hot-12-5-1797906098913.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-12/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-13' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-13', 1, N'/uploads/hotels/hotel-hot-13-1-1797906771939.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-13/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-13' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-13', 2, N'/uploads/hotels/hotel-hot-13-2-1797906772012.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-13/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-13' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-13', 3, N'/uploads/hotels/hotel-hot-13-3-1797906772077.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-13/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-13' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-13', 4, N'/uploads/hotels/hotel-hot-13-4-1797906772143.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-13/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-13' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-13', 5, N'/uploads/hotels/hotel-hot-13-5-1797906772217.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-13/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-14' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-14', 1, N'/uploads/hotels/hotel-hot-14-1-1797907198286.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-14/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-14' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-14', 2, N'/uploads/hotels/hotel-hot-14-2-1797907198467.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-14/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-14' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-14', 3, N'/uploads/hotels/hotel-hot-14-3-1797907198644.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-14/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-14' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-14', 4, N'/uploads/hotels/hotel-hot-14-4-1797907198681.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-14/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-15' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-15', 1, N'/uploads/hotels/hotel-hot-15-1-1797907713574.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-15/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-15' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-15', 2, N'/uploads/hotels/hotel-hot-15-2-1797907713702.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-15/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-15' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-15', 3, N'/uploads/hotels/hotel-hot-15-3-1797907713875.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-15/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-15' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-15', 4, N'/uploads/hotels/hotel-hot-15-4-1797907714055.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-15/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-15' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-15', 5, N'/uploads/hotels/hotel-hot-15-5-1797907714101.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-15/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-16' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-16', 1, N'/uploads/hotels/hotel-hot-16-1-1797908589539.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-16/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-16' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-16', 2, N'/uploads/hotels/hotel-hot-16-2-1797908589720.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-16/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-16' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-16', 3, N'/uploads/hotels/hotel-hot-16-3-1797908589839.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-16/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-16' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-16', 4, N'/uploads/hotels/hotel-hot-16-4-1797908590021.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-16/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-16' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-16', 5, N'/uploads/hotels/hotel-hot-16-5-1797908590213.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-16/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-17' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-17', 1, N'/uploads/hotels/hotel-hot-17-1-1797967554613.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-17/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-17' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-17', 2, N'/uploads/hotels/hotel-hot-17-2-1797967554795.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-17/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-17' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-17', 3, N'/uploads/hotels/hotel-hot-17-3-1797967554997.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-17/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-17' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-17', 4, N'/uploads/hotels/hotel-hot-17-4-1797967555119.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-17/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-17' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-17', 5, N'/uploads/hotels/hotel-hot-17-5-1797967555303.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-17/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-18' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-18', 1, N'/uploads/hotels/hotel-hot-18-1-1797967901342.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-18/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-18' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-18', 2, N'/uploads/hotels/hotel-hot-18-2-1797967901527.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-18/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-18' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-18', 3, N'/uploads/hotels/hotel-hot-18-3-1797967901725.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-18/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-18' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-18', 4, N'/uploads/hotels/hotel-hot-18-4-1797967901899.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-18/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-18' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-18', 5, N'/uploads/hotels/hotel-hot-18-5-1797967902034.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-18/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-2' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-2', 1, N'/uploads/hotels/hotel-hot-2-1-1797889315840.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-2/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-2' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-2', 2, N'/uploads/hotels/hotel-hot-2-2-1797889316031.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-2/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-2' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-2', 3, N'/uploads/hotels/hotel-hot-2-3-1797889316224.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-2/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-2' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-2', 4, N'/uploads/hotels/hotel-hot-2-4-1797889316429.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-2/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-2' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-2', 5, N'/uploads/hotels/hotel-hot-2-5-1797889316623.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-2/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-3' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-3', 1, N'/uploads/hotels/hotel-hot-3-1-1797889875795.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-3/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-3' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-3', 2, N'/uploads/hotels/hotel-hot-3-2-1797889875876.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-3/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-3' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-3', 3, N'/uploads/hotels/hotel-hot-3-3-1797889875951.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-3/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-3' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-3', 4, N'/uploads/hotels/hotel-hot-3-4-1797889876026.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-3/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-3' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-3', 5, N'/uploads/hotels/hotel-hot-3-5-1797889876109.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-3/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-4' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-4', 1, N'/uploads/hotels/hotel-hot-4-1-1797897289103.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-4/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-4' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-4', 2, N'/uploads/hotels/hotel-hot-4-2-1797897289158.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-4/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-4' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-4', 3, N'/uploads/hotels/hotel-hot-4-3-1797897289300.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-4/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-4' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-4', 4, N'/uploads/hotels/hotel-hot-4-4-1797897289446.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-4/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-4' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-4', 5, N'/uploads/hotels/hotel-hot-4-5-1797897289479.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-4/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-5' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-5', 1, N'/uploads/hotels/hotel-hot-5-1-1797897617511.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-5/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-5' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-5', 2, N'/uploads/hotels/hotel-hot-5-2-1797897617705.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-5/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-5' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-5', 3, N'/uploads/hotels/hotel-hot-5-3-1797897617773.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-5/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-5' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-5', 4, N'/uploads/hotels/hotel-hot-5-4-1797897617969.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-5/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-5' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-5', 5, N'/uploads/hotels/hotel-hot-5-5-1797897618040.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-5/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-6' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-6', 1, N'/uploads/hotels/hotel-hot-6-1-1797898092181.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-6/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-6' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-6', 2, N'/uploads/hotels/hotel-hot-6-2-1797898092377.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-6/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-6' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-6', 3, N'/uploads/hotels/hotel-hot-6-3-1797898092577.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-6/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-6' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-6', 4, N'/uploads/hotels/hotel-hot-6-4-1797898092773.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-6/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-6' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-6', 5, N'/uploads/hotels/hotel-hot-6-5-1797898092969.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-6/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-7' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-7', 1, N'/uploads/hotels/hotel-hot-7-1-1797898724595.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-7/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-7' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-7', 2, N'/uploads/hotels/hotel-hot-7-2-1797898724771.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-7/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-7' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-7', 3, N'/uploads/hotels/hotel-hot-7-3-1797898724935.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-7/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-8' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-8', 1, N'/uploads/hotels/hotel-hot-8-1-1797899263639.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-8/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-8' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-8', 2, N'/uploads/hotels/hotel-hot-8-2-1797899263775.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-8/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-8' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-8', 3, N'/uploads/hotels/hotel-hot-8-3-1797899263856.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-8/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-8' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-8', 4, N'/uploads/hotels/hotel-hot-8-4-1797899264039.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-8/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-8' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-8', 5, N'/uploads/hotels/hotel-hot-8-5-1797899264107.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-8/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-9' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-9', 1, N'/uploads/hotels/hotel-hot-9-1-1797900132606.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-9/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-9' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-9', 2, N'/uploads/hotels/hotel-hot-9-2-1797900132778.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-9/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-9' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-9', 3, N'/uploads/hotels/hotel-hot-9-3-1797900132974.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-9/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-9' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-9', 4, N'/uploads/hotels/hotel-hot-9-4-1797900133166.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-9/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hot-9' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hot-9', 5, N'/uploads/hotels/hotel-hot-9-5-1797900133305.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hot-9/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hte-11' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hte-11', 1, N'/uploads/hotels/hotel-hte-11-1-1797905530454.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hte-11/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hte-11' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hte-11', 2, N'/uploads/hotels/hotel-hte-11-2-1797905530653.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hte-11/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hte-11' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hte-11', 3, N'/uploads/hotels/hotel-hte-11-3-1797905530854.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hte-11/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hte-11' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hte-11', 4, N'/uploads/hotels/hotel-hte-11-4-1797905531056.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hte-11/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[hotel_photos] WHERE [hotel_id] = 'hte-11' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[hotel_photos] ([hotel_id], [photo_order], [photo_url]) VALUES ('hte-11', 5, N'/uploads/hotels/hotel-hte-11-5-1797905531255.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped hotel_photos [hte-11/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- notifications (29 rows)
PRINT N'notifications';
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793265519302-967')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793265519302-967', N'chat', N'💬 رسالة جديدة في الشات بوت', N'أرسل شركة المدى لنقل الركاب (شركة نقل سياحي): "السلم عليكم"', N'admin', N'/dashboard/admin', 1, '2026-10-29T11:18:39.303', N'chat-1793265516951', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793265519302-967]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793265550344-945')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793265550344-945', N'chat', N'💬 رسالة جديدة في الشات بوت', N'أرسل شركة المدى لنقل الركاب (شركة نقل سياحي): "اريد ان اتواصل معكم لتجديد العقد قبل انتهائه المده"', N'admin', N'/dashboard/admin', 1, '2026-10-29T11:19:10.343', N'chat-1793265547812', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793265550344-945]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793265599578-307')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793265599578-307', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "وعليم السلام"', N'company', N'/dashboard/transport?tab=support', 0, '2026-10-29T11:19:59.580', NULL, NULL, NULL, NULL, '126543', NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793265599578-307]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793265628521-731')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793265628521-731', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "قم بزيارة ارقرب فرع للمنصة واحضر وياريت يحضر الرئي..."', N'company', N'/dashboard/transport?tab=support', 0, '2026-10-29T11:20:28.523', NULL, NULL, NULL, NULL, '126543', NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793265628521-731]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793269780717-802')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793269780717-802', N'chat', N'💬 رسالة جديدة في الشات بوت', N'أرسل محمد الحاراتي (سائق معتمد): "السلام عليكم عندي استفسار منك"', N'admin', N'/dashboard/admin', 1, '2026-10-29T12:29:40.717', N'chat-1793269780258', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793269780717-802]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793269782590-993')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793269782590-993', N'chat', N'💬 رسالة جديدة في الشات بوت', N'أرسل محمد الحاراتي (سائق معتمد): "💳 استفسار بخصوص الدفع أو المستحقات"', N'admin', N'/dashboard/admin', 1, '2026-10-29T12:29:42.590', N'chat-1793269782204', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793269782590-993]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793270341126-943')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793270341126-943', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "وعليكم السلام"', N'driver', N'/dashboard/driver?tab=support', 1, '2026-10-29T12:39:01.127', NULL, NULL, NULL, '87464243', NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793270341126-943]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1793270345009-232')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1793270345009-232', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "تفضل"', N'driver', N'/dashboard/driver?tab=support', 0, '2026-10-29T12:39:05.010', NULL, NULL, NULL, '87464243', NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1793270345009-232]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810525995-8923')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810525995-8923', N'chat', N'💬 رسالة دعم جديدة من مروان طابله', N'السلام عليكم', N'admin', N'/dashboard/admin?tab=inquiries_chat', 1, '2026-12-09T12:02:05.997', N'support-msg-1', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810525995-8923]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810665597-9993')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810665597-9993', N'chat', N'💬 رسالة دعم جديدة من مروان طابله', N'💳 استفسار بخصوص الدفع أو المستحقات', N'admin', N'/dashboard/admin?tab=inquiries_chat', 1, '2026-12-09T12:04:25.597', N'support-msg-2', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810665597-9993]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810685249-8736')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810685249-8736', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "أهلاً وسهلاً! كيف يمكنني مساعدتك؟"', N'guide', N'/dashboard/guide?tab=support', 1, '2026-12-09T12:04:45.253', NULL, NULL, 'M-8374', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810685249-8736]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810759731-9084')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810759731-9084', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "أهلاً وسهلاً! كيف يمكنني مساعدتك؟"', N'guide', N'/dashboard/guide?tab=support', 1, '2026-12-09T12:05:59.733', NULL, NULL, 'M-8374', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810759731-9084]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810829243-5861')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810829243-5861', N'chat', N'💬 رسالة دعم جديدة من على صلاح', N'🚨 مشكلة عاجلة بحاجة لمساعدة الإدارة', N'admin', N'/dashboard/admin?tab=inquiries_chat', 1, '2026-12-09T12:07:09.243', N'support-msg-3', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810829243-5861]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1796810852090-1891')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1796810852090-1891', N'chat', N'💬 رد جديد من إدارة منصة دلّني', N'رد المشرف الإداري: "أهلاً وسهلاً! كيف يمكنني مساعدتك؟"', N'tourist', N'/dashboard/tourist?tab=support', 1, '2026-12-09T12:07:32.097', NULL, 'A855Q76', NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1796810852090-1891]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797072432061-4742')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797072432061-4742', N'chat', N'رد جديد من إدارة دلّني', N'تمت مراجعة طلبك بنجاح ✅', N'guide', N'/dashboard/guide?tab=support', 1, '2026-12-17T00:33:47.473', N'support-out-7451f59261bb4411-4', NULL, 'M-8374', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797072432061-4742]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797072485350-6431')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797072485350-6431', N'chat', N'رد جديد من إدارة دلّني', N'سيتواصل معك أحد المشرفين قريباً', N'tourist', N'/dashboard/tourist?tab=support', 1, '2026-12-14T11:37:30.750', N'support-out-bd2681b8228ab154-5', 'A855Q76', NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797072485350-6431]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797072521046-5339')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797072521046-5339', N'chat', N'رسالة دعم جديدة من على صلاح', N'مشكلة عاجلة بحاجة لمساعدة الإدارة', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=tourist-A855Q76', 1, '2026-12-14T11:37:45.023', N'support-in-bd2681b8228ab154-6', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797072521046-5339]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797072835469-7023')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797072835469-7023', N'chat', N'رسالة دعم جديدة من مروان طابله', N'اقتراح لتحسين خدمات المنصة', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=guide-M-8374', 1, '2026-12-17T00:33:38.240', N'support-in-7451f59261bb4411-7', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797072835469-7023]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797237674789-3955')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797237674789-3955', N'chat', N'رسالة دعم جديدة من زائر', N'مشكلة عاجلة بحاجة لمساعدة الإدارة', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=visitor-1797237671934-ziq058dq', 1, '2026-12-14T10:41:14.790', N'support-in-7c9fbef016735827-13', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797237674789-3955]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797241147086-2545')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797241147086-2545', N'chat', N'رسالة دعم جديدة من على شادي', N'مشكلة عاجلة بحاجة لمساعدة الإدارة', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=tourist-1200376772628', 1, '2026-12-14T11:39:07.087', N'support-in-0277c9cc6ec1c84c-17', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797241147086-2545]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797280984448-1409')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797280984448-1409', N'chat', N'رسالة دعم جديدة من شركة الصفوة لتاجير السيارات', N'مشكلة عاجلة بحاجة لمساعدة الإدارة', N'admin', N'/dashboard/admin?tab=inquiries_chat&chat=transport-847463', 1, '2026-12-14T22:43:04.447', N'support-in-f8e94477e020ea0d-18', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797280984448-1409]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797281022369-3131')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797281022369-3131', N'chat', N'رد جديد من إدارة دلّني', N'أهلاً وسهلاً! كيف يمكنني مساعدتك؟', N'company', N'/dashboard/transport?tab=support', 1, '2026-12-14T22:43:42.370', N'support-out-f8e94477e020ea0d-19', NULL, NULL, NULL, '847463', NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797281022369-3131]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797546345483-5088')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797546345483-5088', N'contract', N'تم تقييد حسابك: ترخيص الإرشاد قارب على الانتهاء', N'ترخيص الإرشاد الخاص بك ينتهي بتاريخ 2027-01-01، فتم تقييد حسابك ولا يمكن استخدامه لأي غرض حتى تجدده. أرسل الوثيقة الجديدة وتاريخ انتهائها من صفحة تسجيل الدخول، وبعد مراجعة الإدارة يعود حسابك.', N'guide', N'/auth/login', 0, '2026-12-18T00:25:45.483', N'licence-restricted-guide-W-82778-2027-01-01-guide', NULL, 'W-82778', NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797546345483-5088]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797546345495-3336')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797546345495-3336', N'contract', N'تم تقييد حساب المرشد (فادي عمر)', N'قُيِّد حساب المرشد (فادي عمر) برقم (W-82778) تلقائياً، لأن ترخيص الإرشاد ينتهي بتاريخ 2027-01-01. يعود الحساب بعد تجديد الترخيص.', N'admin', N'/dashboard/admin?tab=guides&focus=W-82778', 1, '2026-12-18T00:25:45.497', N'licence-restricted-guide-W-82778-2027-01-01-admin', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797546345495-3336]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797546345818-2496')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797546345818-2496', N'system', N'تنظيف البيانات اليومي', N'حُذف: 7 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 0, '2026-12-18T00:25:45.817', N'data-retention-20261218002545', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797546345818-2496]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797637250045-5831')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797637250045-5831', N'contract', N'عقد شراكة ينتهي بعد 12 يوماً: مطعم نارنج Naranj Restaurant', N'ينتهي عقد الشراكة مع مطعم/مقهى (مطعم نارنج Naranj Restaurant) بتاريخ 2026-12-31، أي بعد 12 يوماً. يرجى التواصل معهم لتجديد العقد قبل انتهائه.', N'admin', N'/dashboard/admin?tab=restaurants&focus=res-14', 0, '2026-12-19T01:40:50.047', N'contract-end-r-res-14-2026-12-31', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797637250045-5831]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797643642836-9304')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797643642836-9304', N'system', N'تنظيف البيانات اليومي', N'حُذف: 2 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 0, '2026-12-19T03:27:22.837', N'data-retention-20261219032722', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797643642836-9304]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797901202109-9733')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797901202109-9733', N'system', N'تنظيف البيانات اليومي', N'حُذف: 3 رمز دخول منتهٍ.', N'admin', N'/dashboard/admin', 0, '2026-12-22T03:00:02.110', N'data-retention-20261222030002', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797901202109-9733]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[notifications] WHERE [id] = 'notif-1797906099007-7937')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[notifications] ([id], [type], [title], [body], [recipient_role], [link], [is_read], [created_at], [dedupe_key], [tourist_id], [guide_license_number], [driver_license_number], [company_contract_number], [organizer_id]) VALUES ('notif-1797906099007-7937', N'contract', N'عقد شراكة ينتهي بعد 9 أيام: فندق المتوسط - سرت', N'ينتهي عقد الشراكة مع فندق (فندق المتوسط - سرت) بتاريخ 2026-12-31، أي بعد 9 أيام. يرجى التواصل معهم لتجديد العقد قبل انتهائه.', N'admin', N'/dashboard/admin?tab=hotels&focus=hot-12', 0, '2026-12-22T04:21:39.007', N'contract-end-h-hot-12-2026-12-31', NULL, NULL, NULL, NULL, NULL);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped notifications [notif-1797906099007-7937]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_photos (5 rows)
PRINT N'restaurant_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-41' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-41', 1, N'/uploads/restaurants/restaurant-res-41-1-1797974460751.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-41/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-41' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-41', 2, N'/uploads/restaurants/restaurant-res-41-2-1797974461608.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-41/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-41' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-41', 3, N'/uploads/restaurants/restaurant-res-41-3-1797974461788.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-41/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-41' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-41', 4, N'/uploads/restaurants/restaurant-res-41-4-1797974462007.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-41/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-41' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-41', 5, N'/uploads/restaurants/restaurant-res-41-5-1797974462196.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-41/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- support_messages (22 rows)
PRINT N'support_messages';
SET IDENTITY_INSERT dbo.[support_messages] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (1, N'guide-M-8374', 0, NULL, N'السلام عليكم', 1, '2026-12-09T12:02:05.827');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (2, N'guide-M-8374', 0, NULL, N'💳 استفسار بخصوص الدفع أو المستحقات', 1, '2026-12-09T12:04:25.587');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (3, N'tourist-A855Q76', 0, NULL, N'🚨 مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-09T12:07:09.233');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (4, N'guide-M-8374', 1, 1, N'أهلاً وسهلاً! كيف يمكنني مساعدتك؟', 1, '2026-12-12T12:47:12.033');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (5, N'tourist-A855Q76', 1, 1, N'أهلاً وسهلاً! كيف يمكنني مساعدتك؟', 1, '2026-12-12T12:48:05.337');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 6)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (6, N'tourist-A855Q76', 0, NULL, N'💳 استفسار بخصوص الدفع أو المستحقات', 1, '2026-12-12T12:48:40.993');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 7)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (7, N'guide-M-8374', 0, NULL, N'🚨 مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-12T12:53:55.437');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 8)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (8, N'guide-M-8374', 1, 1, N'يمكنك الحجز من صفحة الرحلات', 1, '2026-12-12T12:54:28.077');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 9)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (9, N'tourist-A855Q76', 0, NULL, N'🚨 مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-12T14:10:34.780');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 10)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (10, N'tourist-A855Q76', 1, 1, N'سيتواصل معك أحد المشرفين قريباً', 1, '2026-12-12T14:11:12.193');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [10]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 11)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (11, N'tourist-A855Q76', 0, NULL, N'💳 استفسار بخصوص الدفع أو المستحقات', 1, '2026-12-12T14:40:32.437');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [11]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 12)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (12, N'tourist-A855Q76', 0, NULL, N'💳 استفسار بخصوص الدفع أو المستحقات', 1, '2026-12-12T14:40:45.380');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 14)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (14, N'tourist-A855Q76', 0, NULL, N'مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-14T11:36:29.017');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 15)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (15, N'tourist-A855Q76', 1, 1, N'سيتواصل معك أحد المشرفين قريباً', 1, '2026-12-14T11:37:30.727');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 16)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (16, N'tourist-A855Q76', 0, NULL, N'مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-14T11:37:45.013');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 17)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (17, N'tourist-1200376772628', 0, NULL, N'مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-14T11:39:07.067');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 18)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (18, N'transport-847463', 0, NULL, N'مشكلة عاجلة بحاجة لمساعدة الإدارة', 1, '2026-12-14T22:43:04.430');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 19)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (19, N'transport-847463', 1, 1, N'أهلاً وسهلاً! كيف يمكنني مساعدتك؟', 1, '2026-12-14T22:43:42.347');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 20)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (20, N'guide-M-8374', 0, NULL, N'استفسار بخصوص الدفع أو المستحقات', 1, '2026-12-17T00:33:16.703');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 21)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (21, N'guide-M-8374', 1, 1, N'أهلاً وسهلاً! كيف يمكنني مساعدتك؟', 1, '2026-12-17T00:33:28.823');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 22)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (22, N'guide-M-8374', 0, NULL, N'اقتراح لتحسين خدمات المنصة', 1, '2026-12-17T00:33:38.230');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[support_messages] WHERE [id] = 23)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[support_messages] ([id], [session_id], [from_admin], [admin_id], [body], [is_read], [created_at]) VALUES (23, N'guide-M-8374', 1, 1, N'تمت مراجعة طلبك بنجاح ✅', 1, '2026-12-17T00:33:47.460');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped support_messages [23]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[support_messages] OFF;

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 410.';
SET NOEXEC OFF;
