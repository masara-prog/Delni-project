-- =====================================================================
-- Delni: malls and restaurants from Mohamed's DelniDB, 2026-12-21 22:09
-- For Khansa: run in SSMS on DelniDB AFTER the upgrade_*.sql files (up to upgrade_2026-12-29.sql) and the migrations up to 2026_12_29.
-- Safe to run more than once: a row is inserted only if its primary key is not there yet.
-- Existing rows are never changed or deleted. A row that clashes (e.g. same email) is skipped
-- and printed in the Messages tab with the reason.
-- Only these tables: restaurants_cafes, restaurant_photos, restaurant_features, restaurant_branches, malls, mall_photos, mall_services.
-- The pictures are in public/uploads/malls and public/uploads/restaurants (git pull brings them).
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
IF OBJECT_ID('dbo.restaurant_branches') IS NULL OR OBJECT_ID('dbo.mall_services') IS NULL OR COL_LENGTH('restaurants_cafes', 'created_at') IS NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL
BEGIN
  RAISERROR(N'Run php artisan migrate first (up to 2026_12_29: created_at, and closed_day dropped from malls).', 16, 1);
  SET NOEXEC ON;
END
DECLARE @added INT = 0, @skipped INT = 0;

-- ---- restaurants_cafes (77 rows)
PRINT N'restaurants_cafes';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = '345434')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('345434', N'مطعم فالنسيا', N'وجبات سريعة وعالمية', N'طرابلس', '0911801039', N'يُعد مطعم فالنسيا من المطاعم الموجودة في منطقة قصر بن غشير، ويقدم مجموعة متنوعة من الوجبات السريعة والسندوتشات', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/KGm8WnuNq8ob7hN39', 2, '20261218', '20270623', N'نشط', '2026-12-18T02:37:25.891');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [345434]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = '3464323')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('3464323', N'مطعم تقسيم', N'مأكولات شعبية وتراثية', N'طرابلس', '0917000035', N'يُعد من أبرز الوجهات لعشاق المأكولات التركية والمتوسطية، ويتميز بتجربة طعام أصيلة وأجواء مريحة.', N'11:00 ص – 11:30 م', N'https://www.google.com/maps/dir/?api=1&destination=%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%AD%D9%8A%D8%A9%2C%20%D8%B7%D8%B1%D8%A7%D8%A8%D9%84%D8%B3%2C%20%D8%B4%D8%B9%D8%A8%D9%8A%D8%A9%20%D8%B7%D8%B1%D8%A7%D8%A8%D9%84%D8%B3', 5, '20261103', '20271231', N'نشط', '2026-11-03T13:45:56.985');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [3464323]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = '8765434')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('8765434', N'مطعم الروبيان', N'مأكولات بحرية وأسماك', N'طرابلس', '0910332000', N'تبي تعزم...قوي قلبك واعزم صح 😉🐟🦐
يستقبلكم مطعم الروبيان لإقامة عزوماتكم ومناسباتكم، وسط أجواء مميزة وتجربة بحرية متكاملة، مع تشكيلة متنوعة من الأصناف البحرية التي تلبي مختلف الأذواق.👌🔥', N'12:00 ظهراً – 12:00 ليلاً.', N'https://l.facebook.com/l.php?u=https%3A%2F%2Fwww.google.com%2Fmaps%2Fdir%2F%3Fapi%3D1%26destination%3D32.878127505485%252C13.143639564514&h=AUBWETgve8ZED0fR1EHF82Gki2HU6toCxs1qUB04D2aCZO6I5DPIyj2FlFk4j2M_i1F8KS5DPaYv29ZTXyvLYyEbjAiyVzswVI1_zQhSGtBfbXiBk6O9-o05Y1pXL76reSUncEmgZ7nreMFbo8rPQw', 0, '20261108', '20281231', N'موقوف', '2026-11-08T13:40:02.772');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [8765434]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-1', N'فورنو  بيتزا', N'وجبات سريعة', N'طرابلس', '0914600046', N'ن مطاعم البيتزا المعروفة في طرابلس، ويقدم تشكيلة متنوعة من البيتزا بنكهات وإضافات مختلفة، ليمنح عشاق البيتزا تجربة شهية ومميزة.', N'9:00 ص – 1:00 ص', N'https://maps.app.goo.gl/wKDyqHVjxupY9xUe7', 3, '20261218', '20270630', N'نشط', '2026-12-18T19:34:22.708');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-12')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-12', N'Pause Café – باوز كافيه', N'مأكولات شعبية وتراثية', N'بنغازي', '0924390003', N'مكان مناسب للاستمتاع بالقهوة والمشروبات المتنوعة ووجبات الإفطار في أجواء هادئة.', N'8:00 ص – 12:00 م', N'https://maps.app.goo.gl/8Wfa6t1Giah5MXWHA', 8, '20261219', '20271231', N'نشط', '2026-12-19T03:36:11.626');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-13')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-13', N'Caffe Benghuzzi – قهوة بن غزي', N'كافيه ومقهى عصري', N'بنغازي', '0944444907', N'مقهى يقدم تجربة قهوة مميزة لعشاق المشروبات الكلاسيكية والإسبريسو.', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/Mn4GANNMV2NGmVPQ8', 4, '20261219', '20270630', N'نشط', '2026-12-19T03:42:07.888');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-14')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-14', N'Rancilio Café – رانشيلو كافيه', N'مأكولات شعبية وتراثية', N'بنغازي', '0916526161', N'مقهى يهتم بتقديم القهوة والمشروبات المختصة، ويضم خيارات تناسب محبي القهوة اليومية.', N'8:00 ص – 12:00 ص', N'https://maps.app.goo.gl/y6WKugU13tQUnZKx9', 6, '20261219', '20271231', N'نشط', '2026-12-19T03:50:58.612');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-15')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-15', N'توسكانا – Toscana', N'وجبات سريعة', N'بنغازي', '0926314504', N'يقدم البيتزا والباستا والبرغر والسندويشات والمشروبات.', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/vSX8U8QrGjLXTdFF7', 3, '20261219', '20270630', N'نشط', '2026-12-19T03:57:43.715');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-16')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-16', N'مطعم باي', N'وجبات سريعة', N'أجدابيا', '0920310090', N'يقدم تشكيله متنوعة من الوجبات السريعة  المختلفة بنكهات رائعة', N'11:00 ص – 12:30 ص', N'https://maps.app.goo.gl/yzzUKaaNdiWUzcBq6', 10, '20261219', '20271231', N'نشط', '2026-12-19T04:08:19.856');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-17')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-17', N'بيتزا تايم', N'وجبات سريعة', N'طرابلس', '0946361011', N'تمتعوا بتجربة مميزة لعشاق البيتزا والنكهات الشهية في بيتزا تايم', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/aoY5Zw85G7ojcrXB9', 4, '20261220', '20271231', N'نشط', '2026-12-20T03:26:00.941');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-18')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-18', N'كافى شحات', N'كافيه ومقهى عصري', N'سبها', '0914131608', N'☕ **مقهى مميز يجمع بين الأجواء الهادئة والمشروبات اللذيذة، وجهتك المثالية للاسترخاء والاستمتاع بأجمل الأوقات.**', N'8:00 ص – 1:00 ص', N'https://maps.app.goo.gl/E815JzLvpikLBsCL8', 0, '20261220', '20270630', N'نشط', '2026-12-20T03:54:41.031');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-19')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-19', N'كافي 219', N'كافيه ومقهى عصري', N'طرابلس', '0922199219', N'☕ **كافي 219 – بني وليد**

وجهتك للاستمتاع بأشهى المشروبات والقهوة في أجواء مميزة ومريحة، حيث يلتقي المذاق الرائع بالجلسات الجميلة لقضاء أوقات ممتعة مع الأصدقاء.', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/AMw83h7Z2rq8ctei7', 5, '20261220', '20271231', N'نشط', '2026-12-20T04:46:23.931');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-2', N'مقهى عشق', N'كافيه ومقهى عصري', N'طرابلس', '0930000533', N'يُعد مقهى عشق وجهة مميزة لعشاق القهوة والأجواء الهادئة، حيث يجمع بين المشروبات المتنوعة والجلسات المريحة، ليمنح زواره مساحة مثالية للاسترخاء والاستمتاع بأوقات جميلة.', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/bTq1GL1Xiwj2Vqxj7', 8, '20261218', '20271231', N'نشط', '2026-12-18T20:09:10.905');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-20')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-20', N'فلامينغو كافى', N'كافيه ومقهى عصري', N'صبراتة', '0922400030', N'Coffee juices sweets crepe & pancakes', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/q25jQZimJciijUPc6', 8, '20261220', '20271231', N'نشط', '2026-12-20T04:55:31.029');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-21')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-21', N'الطبجي لسندويتشات', N'وجبات سريعة', N'طرابلس', '0924295465', N'يكاد ان يكون متحف تتذوق فيه اطيب السندويشات', N'8:00 ص – 7:00 م', N'https://maps.app.goo.gl/axY2TpN5fpfsfuMG7', 0, '20261220', '20271231', N'نشط', '2026-12-20T20:04:52.218');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-22')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-22', N'شباك - Shubbak', N'كافيه ومقهى عصري', N'طرابلس', '0915665555', N'شبــاكـ ،قهوة ومخبوزات تروي ذاكرة المكان', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/m2xcuP9GqVdx8vvQ8', 3, '20261220', '20271231', N'نشط', '2026-12-20T20:11:06.133');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-23')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-23', N'مقهى باديه', N'كافيه ومقهى عصري', N'طرابلس', '0926602170', N'حاجة زمنية على الخفيف زيارتكم تشرفنا', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/zhjepeJqTAMaQnPZ9', 2, '20261220', '20271231', N'نشط', '2026-12-20T20:15:55.921');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-23]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-24')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-24', N'لاكورنو كافي', N'وجبات سريعة', N'طرابلس', '0918197355', N'كافي يقدم مجموعة من السندوتشات بيتزا  وعصائر', N'900 ص – 12:00 م', N'https://maps.app.goo.gl/kwxNdfSUc269jnhu6', 2, '20261220', '20270630', N'نشط', '2026-12-20T20:25:29.614');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-24]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-25')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-25', N'مطعم بوريتو', N'وجبات سريعة', N'البيضاء', '0919998993', N'مطعم متخصص في تحضير ساندويتشات البوريتو المكسيكية الطازجة بمكونات عالية الجودة ونكهات أصيلة', N'11:00 م – 1:00 ص', N'https://maps.app.goo.gl/3YJLTpQ8GWqKffMU8', 0, '20261221', '20270630', N'نشط', '2026-12-21T01:49:41.132');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-25]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-26')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-26', N'بيت البرجر - Burger House', N'وجبات سريعة', N'بنغازي', '0919552044', N'إنضم إلينا في مغامرة تذوق لن تنساها !', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/2rrRPfsUZQrcscix7', 4, '20261221', '20271231', N'نشط', '2026-12-21T01:54:04.835');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-26]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-27')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-27', N'كويك بايت - Quick Bite', N'مأكولات شعبية وتراثية', N'البيضاء', '0935222881', N'كويك بايت 🍔
خوذلك جرعة سعادة', N'11:00 ص – 12:00 م', N'https://maps.app.goo.gl/yX625tsCd7BxGz5f7', 0, '20261221', '20271231', N'نشط', '2026-12-21T02:02:18.368');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-27]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-28')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-28', N'ريكسوس كافي', N'وجبات سريعة', N'الزاوية', '0926567000', N'بيتك ومطرحك للإستمتاع بالاكل', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/K7odAVLeU6uqVZrJ6', 4, '20261221', '20271231', N'نشط', '2026-12-21T02:24:33.107');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-28]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-29')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-29', N'Pavlova Bakery & Pastry', N'مأكولات شعبية وتراثية', N'بنغازي', '0930570070', N'لكل صنف قصـــة', N'9:00 ص – 12:00 م', N'https://maps.app.goo.gl/VTUrHoFh4DFaUMSK8', 6, '20261221', '20271231', N'نشط', '2026-12-21T02:56:57.254');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-29]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-3', N'كودو', N'مأكولات شعبية وتراثية', N'طرابلس', '0915528630', N'وجهة مميزة لمحبي الوجبات السريعة، حيث يقدم تشكيلة متنوعة من السندويتشات والبرغر والدجاج والوجبات الشهية، بنكهة مميزة وخيارات تناسب مختلف الأذواق.', N'11:00 ص – 12:30 ص', N'https://maps.app.goo.gl/LQSTyUiodkL81zCKA', 5, '20261218', '20271231', N'نشط', '2026-12-18T21:44:23.619');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-30')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-30', N'Chicago restaurant شيكاغو', N'وجبات سريعة', N'درنة', '0929491777', N'لحضة سعادتك تبدأ مع شيكاغو (Chicago)', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/DBmLgxVgXURkAbVb8', 2, '20261221', '20270630', N'نشط', '2026-12-21T03:33:16.319');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-30]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-31')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-31', N'Karo Cafe‎‏.', N'كافيه ومقهى عصري', N'درنة', '0928949444', N'Welcome to Karo Cafe, where comfort meets community, embrace tranquility in our cozy haven, perfect for work, study, or simply unwinding with loved ones. Friends can enjoy their time together over a cup of warmth and creativity in every sip.', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/uFBRgHSfq6Mzw3GQ7', 3, '20261221', '20271231', N'نشط', '2026-12-21T03:39:29.499');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-31]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-32')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-32', N'كافيه الصحابه - Al-Sahaba Cafe', N'كافيه ومقهى عصري', N'درنة', '0915804405', N'مش بس قهوة… عندنا حكاية طعم', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/MRzHgM65sTiafxbU9', 4, '20261221', '20271231', N'نشط', '2026-12-21T03:47:25.837');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-32]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-33')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-33', N'مطعم لاقونـا - Laguna Restaurant', N'وجبات سريعة', N'مصراتة', '0910800017', N'طعم يكمّل الحلاوة في كل لقمة', N'10:00 ص – 12:00 م', N'https://maps.app.goo.gl/V8VgcoX14DfXbfzF8', 2, '20261221', '20271231', N'نشط', '2026-12-21T21:51:53.212');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-33]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-34')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-34', N'مطعم العمده', N'وجبات سريعة', N'أوباري', '0946908805', N'نقدم لكم أشهى الأطباق بأعلي جودة وأطيب مذاق', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/KtegzAsx4NeJ2UAF8', 2, '20261221', '20270630', N'نشط', '2026-12-21T22:41:02.497');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-34]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-35')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-35', N'مقهي البلاس the palace cafe', N'كافيه ومقهى عصري', N'صبراتة', '0921409393', N'للحظات الحلوة… نكهة تستحق الاختيار.', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/eRx23EaoK6CXioL77', 8, '20261221', '20271231', N'نشط', '2026-12-21T23:00:26.611');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-35]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-36')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-36', N'سبيادجا . Spiaggia Cafe & Restaurant', N'مأكولات شعبية وتراثية', N'الخمس', '0935600082', N'افيه بإطلالة بحرية على شاطى سبيادجا في مدينة الخمس', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/5PpaGpGvKZeNTwFu6', 10, '20261221', '20271231', N'نشط', '2026-12-21T23:11:20.300');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-36]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-4')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-4', N'CAVE', N'كافيه ومقهى عصري', N'طرابلس', '0916230333', N'يقدم الايس كريم الايطالي المميز مع قائمة واسعة من ,المشروبات الساخنة والباردة ,المخبوزات', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/nQdhNicCtJ5Rdus6A', 4, '20261218', '20271231', N'نشط', '2026-12-18T21:52:45.471');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-5', N'بالبن', N'كافيه ومقهى عصري', N'طرابلس', '0926555857', N'تجربة مميزة لعشاق الوجبات الشهية، من خلال قائمة متنوعة تجمع بين النكهات اللذيذة والتقديم المميز، ليكون وجهة مناسبة للاستمتاع بوجبة ممتعة مع العائلة والأصدقاء.', N'9:00 ص – 11:00 م', N'https://maps.app.goo.gl/7DZhECJiqTZWwYtV7', 5, '20261218', '20271231', N'نشط', '2026-12-18T22:01:59.952');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-6')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-6', N'مايو برغر', N'وجبات سريعة', N'مصراتة', '0922127012', N'استمتع بمذاق البرغر الشهي المحضّر بعناية، مع تشكيلة من السندويتشات والإضافات المميزة التي تجمع بين جودة المكونات وغنى النكهات، لتكون كل وجبة تجربة تستحق التكرار.', N'11:00 ص – 12:30 ص', N'https://maps.app.goo.gl/jyk7uq3Y2JkpN7by5', 4, '20261218', '20271231', N'نشط', '2026-12-18T23:25:23.981');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-7')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-7', N'ماندو', N'وجبات سريعة', N'طرابلس', '0911109500', N'شكيلة شهية من البرغر والسندويشات المحضّرة بمكونات لذيذة ونكهات مميزة، ليمنح عشاق الوجبات السريعة تجربة مليئة بالطعم الرائع في كل لقمة.', N'11:00 ص – 12:30 ص', N'https://maps.app.goo.gl/jabb1eAaAviUVnf69', 6, '20261218', '20271231', N'نشط', '2026-12-18T23:37:24.219');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-8')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-8', N'كارفي', N'كافيه ومقهى عصري', N'طرابلس', '0921000241', N'يومك المِثالي يبدأ من كارڤي', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/W9VDSD5xVStMRMos9', 2, '20261218', '20271231', N'نشط', '2026-12-18T23:46:37.428');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'caf-9')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('caf-9', N'Arabica – أرابيكا', N'كافيه ومقهى عصري', N'بنغازي', '0911233355', N'مقهى عصري يقدم تشكيلة من القهوة والمشروبات الساخنة والباردة في أجواء مريحة.', N'8:00 ص – 12:00 م', N'https://maps.app.goo.gl/FJ1Ra1HwXx4qQfgq6', 10, '20261219', '20270630', N'نشط', '2026-12-19T02:10:10.120');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [caf-9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-1')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-1', N'مطعم فتوش', N'مطاعم عالمية', N'طرابلس', '0911990800', N'فتوش فن الضيافة اللبنانية والشامية', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/cm1kt7uQ31XuNPiZ8', 3, '20261218', '20271231', N'موقوف', '2026-12-18T17:05:44.743');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-10')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-10', N'مطعم السيندباد', N'مأكولات بحرية وأسماك', N'طرابلس', '0942879798', N'استمتع بتجربة بحرية لا تُنسى في مطعم سندباد للمأكولات البحرية، حيث تلتقي نضارة البحر بروعة النكهات، مع تشكيلة شهية من الأسماك والروبيان والمأكولات البحرية المحضّرة بعناية.', N'11:00 ص – 12:30 w', N'https://maps.app.goo.gl/xFmfpvRuWzyA44349', 7, '20261218', '20270630', N'نشط', '2026-12-18T23:19:02.074');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-10]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-11')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-11', N'dipndip', N'مطاعم عالمية', N'طرابلس', '0919464444', N'يقدم المطعم تجربة متكاملة لعشاق الطعام، مع قائمة متنوعة تجمع بين الأطباق', N'8:00 ص – 12:00 ص', N'https://maps.app.goo.gl/tpx2pJVRzdaZrQjy6', 0, '20261218', '20271231', N'نشط', '2026-12-18T23:58:09.886');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-11]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-12')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-12', N'بيزا Pisa', N'مطاعم عالمية', N'بنغازي', '0927222223', N'مطعم ومقهى في مدينة بنغازي، يقدم مزيجًا رائعًا من المأكولات والمشروبات الممتازة للسياح والمقيمين.', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/haMwoWb1Bf6jKrRx5', 10, '20261219', '20270311', N'نشط', '2026-12-19T01:27:50.734');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-13')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-13', N'Mood Restaurant & Cafe', N'مطاعم عالمية', N'بنغازي', '0913099888', N'استمتع بتجربة تجمع بين روعة المذاق وتنوع المطابخ العالمية، من الأطباق الإيطالية والمكسيكية إلى البرغر والبيتزا والمعكرونة، مع تشكيلة مميزة من المشروبات والقهوة', N'8:00 ص – 12:00 م', N'https://maps.app.goo.gl/g5V4j2Vq8E9pctPi6', 12, '20261219', '20271231', N'نشط', '2026-12-19T01:34:16.983');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-14')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-14', N'مطعم نارنج Naranj Restaurant', N'مطاعم عالمية', N'بنغازي', '0912340011', N'نقدم تجربة مذهلة لمحبّي وعشاق المطبخ التركي الأصيل نجمع بين الأصالة والتميُّز لتقديم تجربة تناول طعام استثنائية تأخذ الضُّيوف في رحلة شهية عبر تراث الطهي التركي.', N'10:00 ص – 11:00 م', N'https://maps.app.goo.gl/y2nD7bAoiZiF6HxU7', 8, '20261219', '20271231', N'نشط', '2026-12-19T01:40:48.876');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-15')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-15', N'مطعم بالة للأسماك', N'مأكولات بحرية وأسماك', N'بنغازي', '0946778766', N'تمتع بتجربة بحرية مميزة في مطعم بالة، حيث تلتقي نضارة الأسماك بروعة النكهات، مع تشكيلة شهية من الأسماك الطازجة والمشوية والروبيان والمأكولات البحرية، لتعيش تجربة غنية بمذاق البحر.', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/Yr3iuf2Dt2w8cewL8', 2, '20261219', '20271231', N'نشط', '2026-12-19T01:47:29.679');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-16')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-16', N'بيت الشواء', N'مطاعم عالمية', N'بنغازي', '0928038999', N'منذ عام 1978 نواصل خبرتنا بمسيرة عريقة يفتخر بها مستلهمة من إرث الأجداد وشغف الأجيال، لنقدم في بيت الشواء أشهى أصناف المشويات', N'11:00 ص – 12:30 م', N'https://maps.app.goo.gl/GSnirhGEmKgR1PM16', 10, '20261219', '20271231', N'نشط', '2026-12-19T01:56:16.616');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-17')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-17', N'المطعم التركي شحات', N'مطاعم عالمية', N'شحات', '0926510001', N'تميز المطعم التركي الأصيل بأجوائه الدافئة والضيافة العالية وتشكيلة واسعة من المشاوي التركية ، مع جلسات خارجية تطل علي جمال طبيعة مدينة شحات ، وخدمة سريعة ومضيافة', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/qKeperdV4skb6f9M8', 4, '20261220', '20271231', N'نشط', '2026-12-20T03:14:55.456');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-18')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-18', N'مطعم قورينا للوجبات الشعبية', N'مأكولات شعبية وتراثية', N'شحات', '0924370853', N'زبائننا الكرام نسعى دآئــمــاً لتقديم أفضل الخدمـات الّتي تليق بــكم', N'9:00 ص – 12:00 ص', N'https://maps.app.goo.gl/xr7X7eYkRqCyhPoS9', 5, '20261220', '20271231', N'نشط', '2026-12-20T03:36:58.112');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-19')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-19', N'مطعم الضيافة', N'مأكولات شعبية وتراثية', N'زوارة', '0919551717', N'مطعم يقدم أشهى الأطباق التقليدية بنكهات أصيلة وجودة مميزة، ليمنحكم تجربة تجمع بين المذاق الليبي الأصيل وكرم الضيافة.', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/iMVTGcW72orMqNu57', 6, '20261220', '20271231', N'نشط', '2026-12-20T04:02:11.166');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-2')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-2', N'مطعم الفصول الأربعة', N'مأكولات شعبية وتراثية', N'طرابلس', '0927504444', N'وجهة مميزة لمحبي الأكلات الشعبية الليبية، حيث يقدم مجموعة من الأطباق التقليدية التي تتميز بالنكهة الأصيلة والطابع الليبي الأصيل', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/mv6GqgUp7C8M8n5v7', 4, '20261218', '20271231', N'نشط', '2026-12-18T17:15:37.753');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-20')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-20', N'الوطني للمشاوي والمكرونة', N'مأكولات شعبية وتراثية', N'طرابلس', '0912035444', N'استمتعوا بأصالة المطبخ الليبي مع المبكبكة الليبية', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/6sRzPXrsvGscFp4U6', 2, '20261220', '20270630', N'نشط', '2026-12-20T18:08:48.817');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-21')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-21', N'Dolce Sky', N'مطاعم عالمية', N'مصراتة', '0917654432', N'في Dolce Sky، لكل لحظة تفاصيلها الخاصة..', N'8:00 ص – 12:00 م', N'https://maps.app.goo.gl/K16M3SLAmQL4NqLVA', 3, '20261220', '20271231', N'نشط', '2026-12-20T18:22:53.285');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-22')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-22', N'Dolce Cafe & Restaurant', N'مطاعم عالمية', N'مصراتة', '0910264444', N'كافي ومطعم عائلي نقدم جميع أصناف الوجبات الشرقية والغربية', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/vBRNPXd8k2Pdupjs5', 4, '20261220', '20271231', N'نشط', '2026-12-20T18:35:53.525');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-23')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-23', N'مطعم الروشة Raoucheh Restaurant', N'مطاعم عالمية', N'طرابلس', '0915815858', N'الروشة حيث تلتقي الجودة بفن الضيافة', N'9:00 ص – 12:00 م', N'https://maps.app.goo.gl/25BFZYgD7GU4k8Gg9', 5, '20261220', '20271231', N'نشط', '2026-12-20T18:42:45.333');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-23]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-24')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-24', N'Andalousia Resto & Galleria - أندلسية', N'مطاعم عالمية', N'طرابلس', '0910601888', N'أندلسية، تجربة طعام فاخرة مع إطلالة تاريخية', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/sQgLFCKusT64X5d29', 10, '20261220', '20271231', N'نشط', '2026-12-20T19:00:54.327');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-24]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-25')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-25', N'قصر درغوت', N'مطاعم عالمية', N'طرابلس', '0920080818', N'مطعم ومقهى لاصحاب الاذواق الرفيعه يقدم المطعم التركي والليبي بصوره مميزة', N'7:00 ص – 12:00 م', N'https://maps.app.goo.gl/2vmg1fguUNB2Zb31A', 4, '20261220', '20271231', N'نشط', '2026-12-20T19:54:40.873');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-25]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-26')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-26', N'Casa Morischi', N'مأكولات شعبية وتراثية', N'طرابلس', '0910753636', N'كازاموريسكي حيث المكان يجتمع فيه الفن والطعم الاصيل
متحف ومطعم واجواء ثراتية', N'8:00 ص – 12:00 م', N'https://maps.app.goo.gl/H8pErPJqBqeZM6jq8', 2, '20261220', '20271231', N'نشط', '2026-12-20T20:40:37.891');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-26]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-27')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-27', N'مطعم كاليفورنيا', N'مأكولات بحرية وأسماك', N'زوارة', '0911154499', N'في مطعم كاليفورنيا… الطعم يبدأ من الشغف وينتهي بالإبداع', N'10:00 ص – 12:00 م', N'https://maps.app.goo.gl/PBZmdnaGfksUQrpZ7', 4, '20261220', '20271231', N'نشط', '2026-12-20T21:47:14.617');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-27]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-28')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-28', N'المذاق البكستاني', N'مطاعم عالمية', N'طرابلس', '0918002803', N'أول مطعم باكستاني اصيل في ليبيا ، يقدم أفضل طعم للمأكولات الباكستانية بطابع باكستاني كامل', N'10:00 ص – 12:00 م', N'https://maps.app.goo.gl/baw4Zm4fVrWYmaCN7', 0, '20261220', '20270630', N'نشط', '2026-12-20T22:44:06.031');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-28]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-29')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-29', N'شوايا  - SteakHouse', N'مأكولات شعبية وتراثية', N'طرابلس', '0928885360', N'قدم لكم كل ماهو شهي في عالم المشويات وبنكهات مختلفة ، لنجعل تجربتك مميزة', N'10:00 ص – 12:00 م', N'https://maps.app.goo.gl/uKiXfgXWxrT3g6Fa7', 5, '20261221', '20271231', N'نشط', '2026-12-21T01:41:51.142');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-29]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-3')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-3', N'مطعم الروبيان', N'مأكولات بحرية وأسماك', N'طرابلس', '0910332000', N'ن المطاعم المميزة في طرابلس المتخصصة في المأكولات البحرية، حيث يقدم تشكيلة متنوعة من الأسماك الطازجة والروبيان والكالاماري والمشويات البحرية، إلى جانب السلطات والشوربات، في أجواء مريحة تناسب العائلات ومحبي المأكولات البحرية.', N'11:00 م – 12:00 ص', N'https://maps.app.goo.gl/F2FDxw9RTY8mGcBD8', 4, '20261218', '20271221', N'نشط', '2026-12-18T17:35:30.030');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-30')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-30', N'مطعم اسطنبول السياحي', N'مأكولات شعبية وتراثية', N'البيضاء', '0925445449', N'قدم لكم افضل الوجبات الغربيه والشرقيه والاسماك', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/nePhtd9c24iWX3ji9', 12, '20261221', '20271231', N'نشط', '2026-12-21T02:41:54.188');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-30]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-31')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-31', N'Tiboda Fine Dining Restaurant', N'مأكولات شعبية وتراثية', N'بنغازي', '0916767333', N'حُمل علي عاتقنا ان نكون واجهة بنغازي الأولى | تيبودا', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/81aMpP7YnuySg3D57', 2, '20261221', '20271231', N'نشط', '2026-12-21T02:51:40.774');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-31]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-32')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-32', N'مطعم وكافي الديوان الليبي - Libyan Diwan Restaurant and Cafe', N'مأكولات شعبية وتراثية', N'بنغازي', '0916057712', N'مختص في تقديم الأكلات الليبية الأصيلة، بطاقم نسائي بالكامل.
يمتاز بنكهات بيتية وجودة عالية باستخدام اللحم الوطني الطازج.', N'9:00 ص – 11:30 م', N'https://maps.app.goo.gl/nyGat6x9AteegdSs5', 4, '20261221', '20271231', N'نشط', '2026-12-21T03:07:00.079');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-32]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-33')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-33', N'المنارة للمأكولات البحرية The Lighthouse', N'مأكولات بحرية وأسماك', N'البيضاء', '0910315903', N'بين عالم البحر وسحر المذاق… حكايتنا تبدأ', N'9:00 ص – 11:00 م', N'https://maps.app.goo.gl/hsQrfEVNAagrNKrp8', 3, '20261221', '20271231', N'نشط', '2026-12-21T03:15:49.787');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-33]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-34')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-34', N'مطعم وكافي- Golden Food', N'مطاعم عالمية', N'درنة', '0943921575', N'وجهتكم المميزة لعالم المذاق والجودة، نقدم لكم تشكيلة متنوعة من أشهى الأكلات الغربية', N'900 ص – 12:00 م', N'https://maps.app.goo.gl/jJWDmfBAzNttpQhR7', 5, '20261221', '20271231', N'نشط', '2026-12-21T03:23:34.627');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-34]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-35')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-35', N'مطعم قورينا للمأكولات الشعبية', N'مأكولات شعبية وتراثية', N'مصراتة', '0916114555', N'مكانك الاول لتتعرف على الاكلات الليبية العريقة', N'12:00 م – 1:00 ص', N'https://maps.app.goo.gl/F3Mwu9euN2LavAVUA', 5, '20261221', '20271231', N'نشط', '2026-12-21T21:57:55.235');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-35]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-36')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-36', N'مطعم السفرة', N'مأكولات شعبية وتراثية', N'مصراتة', '0920264961', N'المطعم الاول في مدينة مصراتة المتخصص في البراك والعصبان', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/BhUeuBqn6HMTdpUm9', 4, '20261221', '20271231', N'نشط', '2026-12-21T22:03:58.311');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-36]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-37')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-37', N'Alma Restaurant', N'مطاعم عالمية', N'مصراتة', '0918718000', N'ي كل لقمة قصة ،  وفي كل طبق بصمة  
ألما  توقيعُ من الفخامة في كل طبق', N'10:00 ص – 12:00 م', N'https://maps.app.goo.gl/a6C1THjMfbXbArML6', 7, '20261221', '20271231', N'نشط', '2026-12-21T22:12:27.603');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-37]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-38')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-38', N'ألانيا جريل - Alanya Grill', N'مأكولات شعبية وتراثية', N'طرابلس', '0916649090', N'ي الأنيا جريل نُتقن كل التفاصيل لنأخذك في رحلة ممتعة تجد فيها كل النكهات', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/NBFBAB7ZSnPqE5A76', 8, '20261221', '20271231', N'نشط', '2026-12-21T22:27:17.479');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-38]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-39')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-39', N'Portofino Cafe & ltalian Cuisine', N'مطاعم عالمية', N'طرابلس', '0936667786', N'تذوق الطعم الأصيل واستمتع بتجرِبة لاتُنسى', N'800 ص – 12:00 م', N'https://maps.app.goo.gl/DPw1N86ErwPcmQYx9', 4, '20261221', '20271231', N'نشط', '2026-12-21T22:35:35.430');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-39]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-40')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-40', N'مطعم ومقهي غرناطة - Gernata Restaurant', N'مطاعم عالمية', N'صبراتة', '0915608244', N'موعـدكم مـع تجـربة إستثـنائيـة فـي غـرناطـ', N'9:00 ص – 12:00 م', N'https://maps.app.goo.gl/nz1rFJfeYYg5gXto9', 2, '20261221', '20271231', N'نشط', '2026-12-21T22:50:47.739');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-40]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-5')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-5', N'قصر الوالي', N'مطاعم عالمية', N'طرابلس', '0911926666', N'تجربة مميزة لعشاق المأكولات، من خلال تشكيلة متنوعة من الأطباق والمأكولات الشهية، في أجواء تجمع بين الراحة وحسن الضياف', N'11:00 ص – 12:30 ص', N'https://maps.app.goo.gl/PiVM3EomfHzL2vQ39', 6, '20261218', '20270630', N'نشط', '2026-12-18T17:45:52.910');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-6')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-6', N'مطعم سيدي بوسعيد', N'مطاعم عالمية', N'طرابلس', '0920006433', N'تجربة مميزة لعشاق المأكولات التونسية، من خلال أطباق تجمع بين النكهات الأصيلة والتقاليد التونسية، في أجواء مريحة ومرحّبة.', N'8:00 ص – 11:00 م', N'https://maps.app.goo.gl/8UGY9PeVAXwsmdhz8', 4, '20261218', '20270630', N'نشط', '2026-12-18T18:02:05.996');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-7')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-7', N'مطعم المشوار', N'مطاعم عالمية', N'طرابلس', '0940060008', N'في مطعم المشوار، استمتع بتجربة طعام مميزة تجمع بين أصالة المذاق الشرقي وتنوع الأطباق الشهية، من المشاوي والمقبلات إلى أشهى الأطباق، في أجواء راقية تضفي على زيارتك مذاقاً لا يُنسى.', N'9:00 ص – 11:00 م', N'https://maps.app.goo.gl/JfhDXEzeBCaevB4GA', 3, '20261218', '20270630', N'نشط', '2026-12-18T19:54:00.422');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-8')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-8', N'الوليمة', N'مطاعم عالمية', N'طرابلس', '0918905555', N'دم مطعم الوليمة تجربة مميزة لعشاق المذاق الأصيل، من خلال تشكيلة متنوعة من الأطباق الشهية التي تجمع بين جودة المكونات وروعة التحضير، في أجواء ترحب بالعائلات والأصدقاء.', N'11:00 ص – 11:11 م', N'https://maps.app.goo.gl/LYexvDbdpQjq2TaM6', 5, '20261218', '20271231', N'نشط', '2026-12-18T21:17:07.155');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'res-9')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('res-9', N'مطعم السفير للماكولات الهندية', N'مطاعم عالمية', N'طرابلس', '0916464305', N'تجربة مميزة لعشاق المذاق الهندي الأصيل، من خلال أطباق غنية بالتوابل والنكهات الشرقية، تجمع بين تنوع الوصفات وروعة التحضير، لتأخذ زواره في رحلة شهية إلى المطبخ الهندي.', N'11:00 ص – 11:30 م', N'https://maps.app.goo.gl/oTkRWAULsiiFXupZ8', 6, '20261218', '20271231', N'نشط', '2026-12-18T23:11:50.895');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [res-9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurants_cafes] WHERE [facility_id] = 'TU8263')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurants_cafes] ([facility_id], [facility_name], [facility_type], [city], [phone_number], [description], [working_hours], [google_maps_url], [discount_percentage], [contract_start_date], [contract_end_date], [partnership_status], [created_at]) VALUES ('TU8263', N'مطعم فتوش اللبناني', N'مأكولات شعبية وتراثية', N'طرابلس', '0911990800', N'شركة فتوش للخدمات والاستثمار السياحي تقدم تجربة طعام لبنانية راقية ضمن أجواء أنيقة وهادئة. نحرص على تقديم خدمة متميزة تضاهي أرقى المطاعم، مع الالتزام بالجودة والطابع الشرقي الأصيل.', N'11:00 ص – 11:30 م', N'https://www.bing.com/maps?&mepi=0~~Embedded~Address_Link&ty=18&q=Fattoush%20Lebanese%20Restaurant&ss=ypid.YNC9FE3742D9A59CA9&ppois=32.872806549072266_13.124260902404785_Fattoush%20Lebanese%20Restaurant_YNC9FE3742D9A59CA9~&cp=32.872807~13.124261&v=2&sV=1&FORM=MPSRPL', 0, '20261207', '20271231', N'نشط', '2026-12-07T22:17:43.748');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurants_cafes [TU8263]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_photos (372 rows)
PRINT N'restaurant_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '345434' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('345434', 1, N'/uploads/restaurants/restaurant-345434-1-1797554245891.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [345434/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '345434' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('345434', 2, N'/uploads/restaurants/restaurant-345434-2-1797554246022.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [345434/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '345434' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('345434', 3, N'/uploads/restaurants/restaurant-345434-3-1797554246148.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [345434/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '345434' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('345434', 4, N'/uploads/restaurants/restaurant-345434-4-1797554246275.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [345434/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '345434' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('345434', 5, N'/uploads/restaurants/restaurant-345434-5-1797554246358.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [345434/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '3464323' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('3464323', 1, N'/uploads/restaurants/restaurant-3464323-1-1793706356985.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [3464323/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '3464323' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('3464323', 2, N'/uploads/restaurants/restaurant-3464323-2-1793706357336.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [3464323/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '3464323' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('3464323', 3, N'/uploads/restaurants/restaurant-3464323-3-1793706357595.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [3464323/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '3464323' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('3464323', 4, N'/uploads/restaurants/restaurant-3464323-4-1793706357842.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [3464323/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '3464323' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('3464323', 5, N'/uploads/restaurants/restaurant-3464323-5-1793706358103.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [3464323/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '8765434' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('8765434', 1, N'/uploads/restaurants/restaurant-8765434-1-1794138002772.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [8765434/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '8765434' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('8765434', 2, N'/uploads/restaurants/restaurant-8765434-2-1794138002989.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [8765434/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '8765434' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('8765434', 3, N'/uploads/restaurants/restaurant-8765434-3-1794138003252.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [8765434/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '8765434' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('8765434', 4, N'/uploads/restaurants/restaurant-8765434-4-1794138003574.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [8765434/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = '8765434' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('8765434', 5, N'/uploads/restaurants/restaurant-8765434-5-1794138003836.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [8765434/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-1' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-1', 1, N'/uploads/restaurants/restaurant-caf-1-1-1797615262708.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-1/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-1' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-1', 2, N'/uploads/restaurants/restaurant-caf-1-2-1797615262805.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-1/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-1' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-1', 3, N'/uploads/restaurants/restaurant-caf-1-3-1797615262964.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-1/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-1' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-1', 4, N'/uploads/restaurants/restaurant-caf-1-4-1797615263169.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-1/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-1' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-1', 5, N'/uploads/restaurants/restaurant-caf-1-5-1797615263379.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-1/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-12' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-12', 1, N'/uploads/restaurants/restaurant-caf-12-1-1797644171626.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-12/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-12' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-12', 2, N'/uploads/restaurants/restaurant-caf-12-2-1797644171889.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-12/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-12' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-12', 3, N'/uploads/restaurants/restaurant-caf-12-3-1797644172108.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-12/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-12' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-12', 4, N'/uploads/restaurants/restaurant-caf-12-4-1797644172328.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-12/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-12' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-12', 5, N'/uploads/restaurants/restaurant-caf-12-5-1797644172560.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-12/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-13' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-13', 1, N'/uploads/restaurants/restaurant-caf-13-1-1797644527888.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-13/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-13' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-13', 2, N'/uploads/restaurants/restaurant-caf-13-2-1797644528117.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-13/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-13' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-13', 3, N'/uploads/restaurants/restaurant-caf-13-3-1797644528221.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-13/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-13' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-13', 4, N'/uploads/restaurants/restaurant-caf-13-4-1797644528344.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-13/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-13' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-13', 5, N'/uploads/restaurants/restaurant-caf-13-5-1797644528473.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-13/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-14' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-14', 1, N'/uploads/restaurants/restaurant-caf-14-1-1797645058612.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-14/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-14' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-14', 2, N'/uploads/restaurants/restaurant-caf-14-2-1797645058805.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-14/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-14' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-14', 3, N'/uploads/restaurants/restaurant-caf-14-3-1797645058990.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-14/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-14' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-14', 4, N'/uploads/restaurants/restaurant-caf-14-4-1797645059180.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-14/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-14' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-14', 5, N'/uploads/restaurants/restaurant-caf-14-5-1797645059376.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-14/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-15' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-15', 1, N'/uploads/restaurants/restaurant-caf-15-1-1797645463715.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-15/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-15' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-15', 2, N'/uploads/restaurants/restaurant-caf-15-2-1797645463886.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-15/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-15' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-15', 3, N'/uploads/restaurants/restaurant-caf-15-3-1797645464064.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-15/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-15' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-15', 4, N'/uploads/restaurants/restaurant-caf-15-4-1797645464241.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-15/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-15' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-15', 5, N'/uploads/restaurants/restaurant-caf-15-5-1797645464414.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-15/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-16' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-16', 1, N'/uploads/restaurants/restaurant-caf-16-1-1797646099856.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-16/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-16' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-16', 2, N'/uploads/restaurants/restaurant-caf-16-2-1797646100034.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-16/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-16' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-16', 3, N'/uploads/restaurants/restaurant-caf-16-3-1797646100388.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-16/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-16' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-16', 4, N'/uploads/restaurants/restaurant-caf-16-4-1797646100707.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-16/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-16' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-16', 5, N'/uploads/restaurants/restaurant-caf-16-5-1797646100851.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-16/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-17' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-17', 1, N'/uploads/restaurants/restaurant-caf-17-1-1797729960941.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-17/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-17' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-17', 2, N'/uploads/restaurants/restaurant-caf-17-2-1797729961078.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-17/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-17' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-17', 3, N'/uploads/restaurants/restaurant-caf-17-3-1797729961231.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-17/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-17' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-17', 4, N'/uploads/restaurants/restaurant-caf-17-4-1797729961412.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-17/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-17' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-17', 5, N'/uploads/restaurants/restaurant-caf-17-5-1797729961705.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-17/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-18' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-18', 1, N'/uploads/restaurants/restaurant-caf-18-1-1797731681031.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-18/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-18' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-18', 2, N'/uploads/restaurants/restaurant-caf-18-2-1797731681194.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-18/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-18' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-18', 3, N'/uploads/restaurants/restaurant-caf-18-3-1797731681368.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-18/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-18' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-18', 4, N'/uploads/restaurants/restaurant-caf-18-4-1797731681552.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-18/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-18' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-18', 5, N'/uploads/restaurants/restaurant-caf-18-5-1797731681720.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-18/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-19' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-19', 1, N'/uploads/restaurants/restaurant-caf-19-1-1797734783931.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-19/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-19' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-19', 2, N'/uploads/restaurants/restaurant-caf-19-2-1797734784411.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-19/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-19' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-19', 3, N'/uploads/restaurants/restaurant-caf-19-3-1797734784663.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-19/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-19' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-19', 4, N'/uploads/restaurants/restaurant-caf-19-4-1797734784868.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-19/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-19' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-19', 5, N'/uploads/restaurants/restaurant-caf-19-5-1797734785089.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-19/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-2' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-2', 1, N'/uploads/restaurants/restaurant-caf-2-1-1797617350905.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-2/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-2' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-2', 2, N'/uploads/restaurants/restaurant-caf-2-2-1797617351005.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-2/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-2' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-2', 3, N'/uploads/restaurants/restaurant-caf-2-3-1797617351103.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-2/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-2' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-2', 4, N'/uploads/restaurants/restaurant-caf-2-4-1797617351256.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-2/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-2' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-2', 5, N'/uploads/restaurants/restaurant-caf-2-5-1797617351421.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-2/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-20' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-20', 1, N'/uploads/restaurants/restaurant-caf-20-1-1797735331029.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-20/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-20' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-20', 2, N'/uploads/restaurants/restaurant-caf-20-2-1797735331286.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-20/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-20' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-20', 3, N'/uploads/restaurants/restaurant-caf-20-3-1797735331455.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-20/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-20' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-20', 4, N'/uploads/restaurants/restaurant-caf-20-4-1797735331654.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-20/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-20' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-20', 5, N'/uploads/restaurants/restaurant-caf-20-5-1797735331848.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-20/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-21' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-21', 1, N'/uploads/restaurants/restaurant-caf-21-1-1797789892218.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-21/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-21' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-21', 2, N'/uploads/restaurants/restaurant-caf-21-2-1797789892387.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-21/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-21' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-21', 3, N'/uploads/restaurants/restaurant-caf-21-3-1797789892462.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-21/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-21' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-21', 4, N'/uploads/restaurants/restaurant-caf-21-4-1797789892561.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-21/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-21' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-21', 5, N'/uploads/restaurants/restaurant-caf-21-5-1797789892696.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-21/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-22' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-22', 1, N'/uploads/restaurants/restaurant-caf-22-1-1797790266133.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-22/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-22' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-22', 2, N'/uploads/restaurants/restaurant-caf-22-2-1797790266334.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-22/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-22' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-22', 3, N'/uploads/restaurants/restaurant-caf-22-3-1797790266513.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-22/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-22' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-22', 4, N'/uploads/restaurants/restaurant-caf-22-4-1797790266776.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-22/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-22' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-22', 5, N'/uploads/restaurants/restaurant-caf-22-5-1797790267096.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-22/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-23' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-23', 1, N'/uploads/restaurants/restaurant-caf-23-1-1797790555921.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-23/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-23' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-23', 2, N'/uploads/restaurants/restaurant-caf-23-2-1797790556116.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-23/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-23' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-23', 3, N'/uploads/restaurants/restaurant-caf-23-3-1797790556309.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-23/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-23' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-23', 4, N'/uploads/restaurants/restaurant-caf-23-4-1797790556511.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-23/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-24' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-24', 1, N'/uploads/restaurants/restaurant-caf-24-1-1797791129614.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-24/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-24' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-24', 2, N'/uploads/restaurants/restaurant-caf-24-2-1797791129741.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-24/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-24' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-24', 3, N'/uploads/restaurants/restaurant-caf-24-3-1797791129856.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-24/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-24' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-24', 4, N'/uploads/restaurants/restaurant-caf-24-4-1797791130011.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-24/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-25' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-25', 1, N'/uploads/restaurants/restaurant-caf-25-1-1797810581132.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-25/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-25' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-25', 2, N'/uploads/restaurants/restaurant-caf-25-2-1797810581198.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-25/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-25' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-25', 3, N'/uploads/restaurants/restaurant-caf-25-3-1797810581260.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-25/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-25' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-25', 4, N'/uploads/restaurants/restaurant-caf-25-4-1797810581375.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-25/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-25' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-25', 5, N'/uploads/restaurants/restaurant-caf-25-5-1797810581472.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-25/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-26' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-26', 1, N'/uploads/restaurants/restaurant-caf-26-1-1797810844835.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-26/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-26' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-26', 2, N'/uploads/restaurants/restaurant-caf-26-2-1797810844974.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-26/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-26' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-26', 3, N'/uploads/restaurants/restaurant-caf-26-3-1797810845045.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-26/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-26' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-26', 4, N'/uploads/restaurants/restaurant-caf-26-4-1797810845197.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-26/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-26' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-26', 5, N'/uploads/restaurants/restaurant-caf-26-5-1797810845350.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-26/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-27' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-27', 1, N'/uploads/restaurants/restaurant-caf-27-1-1797811338368.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-27/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-27' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-27', 2, N'/uploads/restaurants/restaurant-caf-27-2-1797811338605.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-27/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-27' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-27', 3, N'/uploads/restaurants/restaurant-caf-27-3-1797811338788.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-27/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-27' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-27', 4, N'/uploads/restaurants/restaurant-caf-27-4-1797811338869.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-27/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-27' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-27', 5, N'/uploads/restaurants/restaurant-caf-27-5-1797811339084.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-27/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-28' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-28', 1, N'/uploads/restaurants/restaurant-caf-28-1-1797812673107.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-28/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-28' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-28', 2, N'/uploads/restaurants/restaurant-caf-28-2-1797812673569.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-28/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-28' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-28', 3, N'/uploads/restaurants/restaurant-caf-28-3-1797812673852.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-28/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-28' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-28', 4, N'/uploads/restaurants/restaurant-caf-28-4-1797812673946.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-28/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-28' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-28', 5, N'/uploads/restaurants/restaurant-caf-28-5-1797812674334.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-28/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-29' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-29', 1, N'/uploads/restaurants/restaurant-caf-29-1-1797814617254.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-29/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-29' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-29', 2, N'/uploads/restaurants/restaurant-caf-29-2-1797814617362.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-29/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-29' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-29', 3, N'/uploads/restaurants/restaurant-caf-29-3-1797814617508.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-29/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-29' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-29', 4, N'/uploads/restaurants/restaurant-caf-29-4-1797814617631.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-29/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-29' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-29', 5, N'/uploads/restaurants/restaurant-caf-29-5-1797814617848.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-29/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-3' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-3', 1, N'/uploads/restaurants/restaurant-caf-3-1-1797623063619.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-3/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-3' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-3', 2, N'/uploads/restaurants/restaurant-caf-3-2-1797623063745.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-3/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-3' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-3', 3, N'/uploads/restaurants/restaurant-caf-3-3-1797623063862.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-3/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-3' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-3', 4, N'/uploads/restaurants/restaurant-caf-3-4-1797623063982.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-3/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-3' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-3', 5, N'/uploads/restaurants/restaurant-caf-3-5-1797623064216.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-3/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-30' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-30', 1, N'/uploads/restaurants/restaurant-caf-30-1-1797816796319.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-30/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-30' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-30', 2, N'/uploads/restaurants/restaurant-caf-30-2-1797816796676.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-30/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-30' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-30', 3, N'/uploads/restaurants/restaurant-caf-30-3-1797816796796.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-30/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-30' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-30', 4, N'/uploads/restaurants/restaurant-caf-30-4-1797816796996.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-30/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-31' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-31', 1, N'/uploads/restaurants/restaurant-caf-31-1-1797817169499.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-31/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-31' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-31', 2, N'/uploads/restaurants/restaurant-caf-31-2-1797817169664.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-31/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-31' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-31', 3, N'/uploads/restaurants/restaurant-caf-31-3-1797817169816.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-31/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-31' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-31', 4, N'/uploads/restaurants/restaurant-caf-31-4-1797817169897.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-31/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-31' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-31', 5, N'/uploads/restaurants/restaurant-caf-31-5-1797817169981.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-31/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-32' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-32', 1, N'/uploads/restaurants/restaurant-caf-32-1-1797817645837.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-32/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-32' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-32', 2, N'/uploads/restaurants/restaurant-caf-32-2-1797817646003.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-32/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-32' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-32', 3, N'/uploads/restaurants/restaurant-caf-32-3-1797817646287.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-32/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-32' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-32', 4, N'/uploads/restaurants/restaurant-caf-32-4-1797817646566.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-32/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-32' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-32', 5, N'/uploads/restaurants/restaurant-caf-32-5-1797817646770.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-32/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-33' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-33', 1, N'/uploads/restaurants/restaurant-caf-33-1-1797882713212.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-33/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-33' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-33', 2, N'/uploads/restaurants/restaurant-caf-33-2-1797882713420.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-33/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-33' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-33', 3, N'/uploads/restaurants/restaurant-caf-33-3-1797882713625.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-33/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-33' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-33', 4, N'/uploads/restaurants/restaurant-caf-33-4-1797882713807.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-33/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-33' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-33', 5, N'/uploads/restaurants/restaurant-caf-33-5-1797882713978.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-33/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-34' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-34', 1, N'/uploads/restaurants/restaurant-caf-34-1-1797885662497.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-34/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-34' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-34', 2, N'/uploads/restaurants/restaurant-caf-34-2-1797885662706.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-34/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-34' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-34', 3, N'/uploads/restaurants/restaurant-caf-34-3-1797885662916.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-34/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-35' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-35', 1, N'/uploads/restaurants/restaurant-caf-35-1-1797886826611.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-35/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-35' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-35', 2, N'/uploads/restaurants/restaurant-caf-35-2-1797886826655.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-35/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-35' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-35', 3, N'/uploads/restaurants/restaurant-caf-35-3-1797886826820.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-35/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-35' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-35', 4, N'/uploads/restaurants/restaurant-caf-35-4-1797886826939.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-35/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-35' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-35', 5, N'/uploads/restaurants/restaurant-caf-35-5-1797886827044.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-35/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-36' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-36', 1, N'/uploads/restaurants/restaurant-caf-36-1-1797887480300.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-36/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-36' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-36', 2, N'/uploads/restaurants/restaurant-caf-36-2-1797887480465.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-36/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-36' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-36', 3, N'/uploads/restaurants/restaurant-caf-36-3-1797887480674.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-36/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-36' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-36', 4, N'/uploads/restaurants/restaurant-caf-36-4-1797887481109.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-36/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-36' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-36', 5, N'/uploads/restaurants/restaurant-caf-36-5-1797887481535.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-36/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-4' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-4', 1, N'/uploads/restaurants/restaurant-caf-4-1-1797623565471.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-4/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-4' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-4', 2, N'/uploads/restaurants/restaurant-caf-4-2-1797623565670.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-4/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-4' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-4', 3, N'/uploads/restaurants/restaurant-caf-4-3-1797623565883.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-4/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-4' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-4', 4, N'/uploads/restaurants/restaurant-caf-4-4-1797623566020.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-4/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-4' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-4', 5, N'/uploads/restaurants/restaurant-caf-4-5-1797623566225.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-4/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-5' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-5', 1, N'/uploads/restaurants/restaurant-caf-5-1-1797624119952.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-5/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-5' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-5', 2, N'/uploads/restaurants/restaurant-caf-5-2-1797624120027.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-5/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-5' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-5', 3, N'/uploads/restaurants/restaurant-caf-5-3-1797624120105.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-5/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-5' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-5', 4, N'/uploads/restaurants/restaurant-caf-5-4-1797624120179.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-5/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-5' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-5', 5, N'/uploads/restaurants/restaurant-caf-5-5-1797624120261.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-5/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-6' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-6', 1, N'/uploads/restaurants/restaurant-caf-6-1-1797629123981.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-6/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-6' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-6', 2, N'/uploads/restaurants/restaurant-caf-6-2-1797629124158.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-6/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-6' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-6', 3, N'/uploads/restaurants/restaurant-caf-6-3-1797629124341.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-6/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-6' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-6', 4, N'/uploads/restaurants/restaurant-caf-6-4-1797629124510.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-6/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-6' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-6', 5, N'/uploads/restaurants/restaurant-caf-6-5-1797629124681.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-6/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-7' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-7', 1, N'/uploads/restaurants/restaurant-caf-7-1-1797629844219.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-7/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-7' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-7', 2, N'/uploads/restaurants/restaurant-caf-7-2-1797629844346.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-7/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-7' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-7', 3, N'/uploads/restaurants/restaurant-caf-7-3-1797629844474.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-7/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-7' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-7', 4, N'/uploads/restaurants/restaurant-caf-7-4-1797629844606.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-7/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-7' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-7', 5, N'/uploads/restaurants/restaurant-caf-7-5-1797629844733.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-7/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-8' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-8', 1, N'/uploads/restaurants/restaurant-caf-8-1-1797630397428.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-8/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-8' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-8', 2, N'/uploads/restaurants/restaurant-caf-8-2-1797630397595.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-8/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-8' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-8', 3, N'/uploads/restaurants/restaurant-caf-8-3-1797630397762.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-8/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-8' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-8', 4, N'/uploads/restaurants/restaurant-caf-8-4-1797630397947.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-8/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-8' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-8', 5, N'/uploads/restaurants/restaurant-caf-8-5-1797630398120.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-8/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-9' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-9', 1, N'/uploads/restaurants/restaurant-caf-9-1-1797639010120.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-9/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-9' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-9', 2, N'/uploads/restaurants/restaurant-caf-9-2-1797639010257.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-9/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-9' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-9', 3, N'/uploads/restaurants/restaurant-caf-9-3-1797639010386.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-9/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-9' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-9', 4, N'/uploads/restaurants/restaurant-caf-9-4-1797639010488.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-9/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'caf-9' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('caf-9', 5, N'/uploads/restaurants/restaurant-caf-9-5-1797639010652.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [caf-9/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-1' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-1', 1, N'/uploads/restaurants/restaurant-res-1-1-1797606344743.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-1/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-1' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-1', 2, N'/uploads/restaurants/restaurant-res-1-2-1797606344888.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-1/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-1' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-1', 3, N'/uploads/restaurants/restaurant-res-1-3-1797606344964.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-1/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-1' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-1', 4, N'/uploads/restaurants/restaurant-res-1-4-1797606345142.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-1/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-1' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-1', 5, N'/uploads/restaurants/restaurant-res-1-5-1797606345216.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-1/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-10' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-10', 1, N'/uploads/restaurants/restaurant-res-10-1-1797628742074.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-10/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-10' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-10', 2, N'/uploads/restaurants/restaurant-res-10-2-1797628742223.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-10/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-10' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-10', 3, N'/uploads/restaurants/restaurant-res-10-3-1797628742359.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-10/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-10' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-10', 4, N'/uploads/restaurants/restaurant-res-10-4-1797628742491.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-10/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-10' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-10', 5, N'/uploads/restaurants/restaurant-res-10-5-1797628742661.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-10/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-11' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-11', 1, N'/uploads/restaurants/restaurant-res-11-1-1797631089886.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-11/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-11' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-11', 2, N'/uploads/restaurants/restaurant-res-11-2-1797631090090.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-11/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-11' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-11', 3, N'/uploads/restaurants/restaurant-res-11-3-1797631090219.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-11/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-11' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-11', 4, N'/uploads/restaurants/restaurant-res-11-4-1797631090416.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-11/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-11' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-11', 5, N'/uploads/restaurants/restaurant-res-11-5-1797631090600.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-11/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-12' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-12', 1, N'/uploads/restaurants/restaurant-res-12-1-1797636470734.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-12/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-12' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-12', 2, N'/uploads/restaurants/restaurant-res-12-2-1797636470900.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-12/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-12' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-12', 3, N'/uploads/restaurants/restaurant-res-12-3-1797636471061.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-12/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-12' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-12', 4, N'/uploads/restaurants/restaurant-res-12-4-1797636471229.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-12/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-12' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-12', 5, N'/uploads/restaurants/restaurant-res-12-5-1797636471364.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-12/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-13' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-13', 1, N'/uploads/restaurants/restaurant-res-13-1-1797636856983.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-13/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-13' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-13', 2, N'/uploads/restaurants/restaurant-res-13-2-1797636857148.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-13/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-13' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-13', 3, N'/uploads/restaurants/restaurant-res-13-3-1797636857552.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-13/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-13' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-13', 4, N'/uploads/restaurants/restaurant-res-13-4-1797636857712.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-13/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-13' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-13', 5, N'/uploads/restaurants/restaurant-res-13-5-1797636857903.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-13/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-14' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-14', 1, N'/uploads/restaurants/restaurant-res-14-1-1797637248876.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-14/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-14' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-14', 2, N'/uploads/restaurants/restaurant-res-14-2-1797637249028.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-14/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-14' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-14', 3, N'/uploads/restaurants/restaurant-res-14-3-1797637249189.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-14/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-14' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-14', 4, N'/uploads/restaurants/restaurant-res-14-4-1797637249572.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-14/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-14' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-14', 5, N'/uploads/restaurants/restaurant-res-14-5-1797637249964.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-14/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-15' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-15', 1, N'/uploads/restaurants/restaurant-res-15-1-1797637649679.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-15/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-15' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-15', 2, N'/uploads/restaurants/restaurant-res-15-2-1797637649882.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-15/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-15' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-15', 3, N'/uploads/restaurants/restaurant-res-15-3-1797637650039.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-15/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-15' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-15', 4, N'/uploads/restaurants/restaurant-res-15-4-1797637650232.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-15/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-15' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-15', 5, N'/uploads/restaurants/restaurant-res-15-5-1797637650407.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-15/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-16' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-16', 1, N'/uploads/restaurants/restaurant-res-16-1-1797638176616.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-16/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-16' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-16', 2, N'/uploads/restaurants/restaurant-res-16-2-1797638176751.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-16/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-16' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-16', 3, N'/uploads/restaurants/restaurant-res-16-3-1797638176980.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-16/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-16' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-16', 4, N'/uploads/restaurants/restaurant-res-16-4-1797638177221.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-16/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-16' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-16', 5, N'/uploads/restaurants/restaurant-res-16-5-1797638177448.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-16/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-17' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-17', 1, N'/uploads/restaurants/restaurant-res-17-1-1797729295456.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-17/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-17' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-17', 2, N'/uploads/restaurants/restaurant-res-17-2-1797729295653.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-17/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-17' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-17', 3, N'/uploads/restaurants/restaurant-res-17-3-1797729295818.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-17/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-17' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-17', 4, N'/uploads/restaurants/restaurant-res-17-4-1797729296004.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-17/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-18' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-18', 1, N'/uploads/restaurants/restaurant-res-18-1-1797730618112.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-18/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-18' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-18', 2, N'/uploads/restaurants/restaurant-res-18-2-1797730618229.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-18/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-18' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-18', 3, N'/uploads/restaurants/restaurant-res-18-3-1797730618349.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-18/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-18' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-18', 4, N'/uploads/restaurants/restaurant-res-18-4-1797730618582.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-18/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-19' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-19', 1, N'/uploads/restaurants/restaurant-res-19-1-1797732131166.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-19/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-19' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-19', 2, N'/uploads/restaurants/restaurant-res-19-2-1797732131344.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-19/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-19' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-19', 3, N'/uploads/restaurants/restaurant-res-19-3-1797732131477.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-19/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-19' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-19', 4, N'/uploads/restaurants/restaurant-res-19-4-1797732131599.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-19/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-19' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-19', 5, N'/uploads/restaurants/restaurant-res-19-5-1797732131723.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-19/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-2' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-2', 1, N'/uploads/restaurants/restaurant-res-2-1-1797606937753.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-2/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-2' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-2', 2, N'/uploads/restaurants/restaurant-res-2-2-1797606937958.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-2/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-2' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-2', 3, N'/uploads/restaurants/restaurant-res-2-3-1797606938136.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-2/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-2' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-2', 4, N'/uploads/restaurants/restaurant-res-2-4-1797606938305.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-2/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-2' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-2', 5, N'/uploads/restaurants/restaurant-res-2-5-1797606938464.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-2/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-20' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-20', 1, N'/uploads/restaurants/restaurant-res-20-1-1797782928817.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-20/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-20' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-20', 2, N'/uploads/restaurants/restaurant-res-20-2-1797782928997.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-20/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-20' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-20', 3, N'/uploads/restaurants/restaurant-res-20-3-1797782929111.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-20/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-21' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-21', 1, N'/uploads/restaurants/restaurant-res-21-1-1797783773285.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-21/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-21' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-21', 2, N'/uploads/restaurants/restaurant-res-21-2-1797783773540.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-21/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-21' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-21', 3, N'/uploads/restaurants/restaurant-res-21-3-1797783773756.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-21/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-21' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-21', 4, N'/uploads/restaurants/restaurant-res-21-4-1797783773963.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-21/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-21' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-21', 5, N'/uploads/restaurants/restaurant-res-21-5-1797783774176.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-21/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-22' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-22', 1, N'/uploads/restaurants/restaurant-res-22-1-1797784553525.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-22/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-22' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-22', 2, N'/uploads/restaurants/restaurant-res-22-2-1797784553719.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-22/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-22' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-22', 3, N'/uploads/restaurants/restaurant-res-22-3-1797784553910.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-22/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-22' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-22', 4, N'/uploads/restaurants/restaurant-res-22-4-1797784554137.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-22/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-22' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-22', 5, N'/uploads/restaurants/restaurant-res-22-5-1797784554335.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-22/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-23' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-23', 1, N'/uploads/restaurants/restaurant-res-23-1-1797784965333.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-23/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-23' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-23', 2, N'/uploads/restaurants/restaurant-res-23-2-1797784965516.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-23/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-23' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-23', 3, N'/uploads/restaurants/restaurant-res-23-3-1797784965694.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-23/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-23' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-23', 4, N'/uploads/restaurants/restaurant-res-23-4-1797784965879.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-23/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-23' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-23', 5, N'/uploads/restaurants/restaurant-res-23-5-1797784966012.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-23/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-24' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-24', 1, N'/uploads/restaurants/restaurant-res-24-1-1797786054327.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-24/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-24' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-24', 2, N'/uploads/restaurants/restaurant-res-24-2-1797786054474.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-24/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-24' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-24', 3, N'/uploads/restaurants/restaurant-res-24-3-1797786054595.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-24/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-24' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-24', 4, N'/uploads/restaurants/restaurant-res-24-4-1797786054798.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-24/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-24' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-24', 5, N'/uploads/restaurants/restaurant-res-24-5-1797786054863.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-24/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-25' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-25', 1, N'/uploads/restaurants/restaurant-res-25-1-1797789280873.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-25/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-25' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-25', 2, N'/uploads/restaurants/restaurant-res-25-2-1797789280912.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-25/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-25' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-25', 3, N'/uploads/restaurants/restaurant-res-25-3-1797789281326.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-25/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-25' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-25', 4, N'/uploads/restaurants/restaurant-res-25-4-1797789281357.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-25/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-25' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-25', 5, N'/uploads/restaurants/restaurant-res-25-5-1797789281390.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-25/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-26' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-26', 1, N'/uploads/restaurants/restaurant-res-26-1-1797792037891.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-26/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-26' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-26', 2, N'/uploads/restaurants/restaurant-res-26-2-1797792038020.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-26/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-26' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-26', 3, N'/uploads/restaurants/restaurant-res-26-3-1797792038117.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-26/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-26' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-26', 4, N'/uploads/restaurants/restaurant-res-26-4-1797792038384.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-26/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-26' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-26', 5, N'/uploads/restaurants/restaurant-res-26-5-1797792038551.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-26/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-27' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-27', 1, N'/uploads/restaurants/restaurant-res-27-1-1797796034617.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-27/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-27' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-27', 2, N'/uploads/restaurants/restaurant-res-27-2-1797796034703.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-27/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-27' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-27', 3, N'/uploads/restaurants/restaurant-res-27-3-1797796034798.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-27/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-27' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-27', 4, N'/uploads/restaurants/restaurant-res-27-4-1797796035002.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-27/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-27' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-27', 5, N'/uploads/restaurants/restaurant-res-27-5-1797796035088.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-27/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-28' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-28', 1, N'/uploads/restaurants/restaurant-res-28-1-1797799446031.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-28/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-28' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-28', 2, N'/uploads/restaurants/restaurant-res-28-2-1797799446464.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-28/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-28' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-28', 3, N'/uploads/restaurants/restaurant-res-28-3-1797799446896.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-28/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-29' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-29', 1, N'/uploads/restaurants/restaurant-res-29-1-1797810111142.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-29/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-29' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-29', 2, N'/uploads/restaurants/restaurant-res-29-2-1797810111283.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-29/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-29' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-29', 3, N'/uploads/restaurants/restaurant-res-29-3-1797810111459.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-29/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-29' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-29', 4, N'/uploads/restaurants/restaurant-res-29-4-1797810111525.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-29/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-29' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-29', 5, N'/uploads/restaurants/restaurant-res-29-5-1797818761923.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-29/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-3' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-3', 1, N'/uploads/restaurants/restaurant-res-3-1-1797608130030.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-3/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-3' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-3', 2, N'/uploads/restaurants/restaurant-res-3-2-1797608130189.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-3/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-3' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-3', 3, N'/uploads/restaurants/restaurant-res-3-3-1797608130367.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-3/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-3' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-3', 4, N'/uploads/restaurants/restaurant-res-3-4-1797608130543.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-3/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-3' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-3', 5, N'/uploads/restaurants/restaurant-res-3-5-1797608130657.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-3/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-30' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-30', 1, N'/uploads/restaurants/restaurant-res-30-1-1797813714188.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-30/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-30' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-30', 2, N'/uploads/restaurants/restaurant-res-30-2-1797813714395.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-30/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-30' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-30', 3, N'/uploads/restaurants/restaurant-res-30-3-1797813714598.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-30/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-30' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-30', 4, N'/uploads/restaurants/restaurant-res-30-4-1797813714796.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-30/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-30' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-30', 5, N'/uploads/restaurants/restaurant-res-30-5-1797813715007.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-30/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-31' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-31', 1, N'/uploads/restaurants/restaurant-res-31-1-1797814300774.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-31/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-31' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-31', 2, N'/uploads/restaurants/restaurant-res-31-2-1797814301211.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-31/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-31' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-31', 3, N'/uploads/restaurants/restaurant-res-31-3-1797814301352.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-31/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-31' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-31', 4, N'/uploads/restaurants/restaurant-res-31-4-1797814301793.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-31/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-31' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-31', 5, N'/uploads/restaurants/restaurant-res-31-5-1797814302177.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-31/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-32' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-32', 1, N'/uploads/restaurants/restaurant-res-32-1-1797815220079.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-32/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-32' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-32', 2, N'/uploads/restaurants/restaurant-res-32-2-1797815220450.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-32/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-32' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-32', 3, N'/uploads/restaurants/restaurant-res-32-3-1797815220629.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-32/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-32' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-32', 4, N'/uploads/restaurants/restaurant-res-32-4-1797815220705.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-32/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-32' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-32', 5, N'/uploads/restaurants/restaurant-res-32-5-1797815220886.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-32/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-33' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-33', 1, N'/uploads/restaurants/restaurant-res-33-1-1797815749787.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-33/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-33' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-33', 2, N'/uploads/restaurants/restaurant-res-33-2-1797815749894.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-33/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-33' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-33', 3, N'/uploads/restaurants/restaurant-res-33-3-1797815749973.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-33/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-33' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-33', 4, N'/uploads/restaurants/restaurant-res-33-4-1797815750130.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-33/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-33' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-33', 5, N'/uploads/restaurants/restaurant-res-33-5-1797815750226.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-33/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-34' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-34', 1, N'/uploads/restaurants/restaurant-res-34-1-1797816214627.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-34/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-34' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-34', 2, N'/uploads/restaurants/restaurant-res-34-2-1797816214807.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-34/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-34' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-34', 3, N'/uploads/restaurants/restaurant-res-34-3-1797816214893.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-34/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-34' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-34', 4, N'/uploads/restaurants/restaurant-res-34-4-1797816215011.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-34/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-35' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-35', 1, N'/uploads/restaurants/restaurant-res-35-1-1797883075235.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-35/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-35' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-35', 2, N'/uploads/restaurants/restaurant-res-35-2-1797883075347.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-35/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-35' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-35', 3, N'/uploads/restaurants/restaurant-res-35-3-1797883075563.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-35/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-35' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-35', 4, N'/uploads/restaurants/restaurant-res-35-4-1797883075816.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-35/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-35' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-35', 5, N'/uploads/restaurants/restaurant-res-35-5-1797883076058.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-35/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-36' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-36', 1, N'/uploads/restaurants/restaurant-res-36-1-1797883438311.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-36/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-36' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-36', 2, N'/uploads/restaurants/restaurant-res-36-2-1797883438741.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-36/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-36' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-36', 3, N'/uploads/restaurants/restaurant-res-36-3-1797883439269.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-36/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-36' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-36', 4, N'/uploads/restaurants/restaurant-res-36-4-1797883439360.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-36/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-37' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-37', 1, N'/uploads/restaurants/restaurant-res-37-1-1797883947603.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-37/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-37' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-37', 2, N'/uploads/restaurants/restaurant-res-37-2-1797883947847.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-37/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-37' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-37', 3, N'/uploads/restaurants/restaurant-res-37-3-1797883948067.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-37/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-37' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-37', 4, N'/uploads/restaurants/restaurant-res-37-4-1797883948295.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-37/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-37' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-37', 5, N'/uploads/restaurants/restaurant-res-37-5-1797883948517.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-37/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-38' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-38', 1, N'/uploads/restaurants/restaurant-res-38-1-1797884837479.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-38/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-38' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-38', 2, N'/uploads/restaurants/restaurant-res-38-2-1797884837700.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-38/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-38' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-38', 3, N'/uploads/restaurants/restaurant-res-38-3-1797884837782.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-38/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-38' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-38', 4, N'/uploads/restaurants/restaurant-res-38-4-1797884837900.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-38/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-38' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-38', 5, N'/uploads/restaurants/restaurant-res-38-5-1797884837987.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-38/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-39' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-39', 1, N'/uploads/restaurants/restaurant-res-39-1-1797885335430.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-39/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-39' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-39', 2, N'/uploads/restaurants/restaurant-res-39-2-1797885335819.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-39/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-39' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-39', 3, N'/uploads/restaurants/restaurant-res-39-3-1797885336203.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-39/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-39' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-39', 4, N'/uploads/restaurants/restaurant-res-39-4-1797885336583.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-39/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-39' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-39', 5, N'/uploads/restaurants/restaurant-res-39-5-1797885336971.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-39/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-40' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-40', 1, N'/uploads/restaurants/restaurant-res-40-1-1797886247739.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-40/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-40' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-40', 2, N'/uploads/restaurants/restaurant-res-40-2-1797886247840.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-40/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-40' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-40', 3, N'/uploads/restaurants/restaurant-res-40-3-1797886248011.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-40/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-40' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-40', 4, N'/uploads/restaurants/restaurant-res-40-4-1797886248209.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-40/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-40' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-40', 5, N'/uploads/restaurants/restaurant-res-40-5-1797886248408.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-40/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-5' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-5', 1, N'/uploads/restaurants/restaurant-res-5-1-1797608752910.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-5/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-5' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-5', 2, N'/uploads/restaurants/restaurant-res-5-2-1797608753010.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-5/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-5' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-5', 3, N'/uploads/restaurants/restaurant-res-5-3-1797608753147.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-5/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-5' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-5', 4, N'/uploads/restaurants/restaurant-res-5-4-1797608753285.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-5/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-5' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-5', 5, N'/uploads/restaurants/restaurant-res-5-5-1797608753403.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-5/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-6' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-6', 1, N'/uploads/restaurants/restaurant-res-6-1-1797609725996.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-6/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-6' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-6', 2, N'/uploads/restaurants/restaurant-res-6-2-1797609726086.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-6/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-6' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-6', 3, N'/uploads/restaurants/restaurant-res-6-3-1797609726243.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-6/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-6' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-6', 4, N'/uploads/restaurants/restaurant-res-6-4-1797609726440.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-6/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-6' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-6', 5, N'/uploads/restaurants/restaurant-res-6-5-1797609726642.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-6/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-7' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-7', 1, N'/uploads/restaurants/restaurant-res-7-1-1797616440422.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-7/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-7' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-7', 2, N'/uploads/restaurants/restaurant-res-7-2-1797616440681.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-7/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-7' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-7', 3, N'/uploads/restaurants/restaurant-res-7-3-1797616440892.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-7/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-7' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-7', 4, N'/uploads/restaurants/restaurant-res-7-4-1797616440996.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-7/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-7' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-7', 5, N'/uploads/restaurants/restaurant-res-7-5-1797616441206.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-7/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-8' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-8', 1, N'/uploads/restaurants/restaurant-res-8-1-1797621427155.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-8/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-8' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-8', 2, N'/uploads/restaurants/restaurant-res-8-2-1797621427314.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-8/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-8' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-8', 3, N'/uploads/restaurants/restaurant-res-8-3-1797621427539.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-8/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-8' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-8', 4, N'/uploads/restaurants/restaurant-res-8-4-1797621427769.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-8/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-8' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-8', 5, N'/uploads/restaurants/restaurant-res-8-5-1797621428010.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-8/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-9' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-9', 1, N'/uploads/restaurants/restaurant-res-9-1-1797628310895.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-9/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-9' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-9', 2, N'/uploads/restaurants/restaurant-res-9-2-1797628311005.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-9/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-9' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-9', 3, N'/uploads/restaurants/restaurant-res-9-3-1797628311131.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-9/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-9' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-9', 4, N'/uploads/restaurants/restaurant-res-9-4-1797628311233.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-9/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'res-9' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('res-9', 5, N'/uploads/restaurants/restaurant-res-9-5-1797628311337.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [res-9/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'TU8263' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('TU8263', 1, N'/uploads/restaurants/restaurant-TU8263-1-1796674663748.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [TU8263/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'TU8263' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('TU8263', 2, N'/uploads/restaurants/restaurant-TU8263-2-1796674664352.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [TU8263/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'TU8263' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('TU8263', 3, N'/uploads/restaurants/restaurant-TU8263-3-1796674664636.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [TU8263/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'TU8263' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('TU8263', 4, N'/uploads/restaurants/restaurant-TU8263-4-1796674665013.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [TU8263/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_photos] WHERE [facility_id] = 'TU8263' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_photos] ([facility_id], [photo_order], [photo_url]) VALUES ('TU8263', 5, N'/uploads/restaurants/restaurant-TU8263-5-1796674665277.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_photos [TU8263/5]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_features (219 rows)
PRINT N'restaurant_features';
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '345434' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('345434', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [345434/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '345434' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('345434', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [345434/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '345434' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('345434', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [345434/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '345434' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('345434', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [345434/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '3464323' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('3464323', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [3464323/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '3464323' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('3464323', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [3464323/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '3464323' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('3464323', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [3464323/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '8765434' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('8765434', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [8765434/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '8765434' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('8765434', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [8765434/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '8765434' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('8765434', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [8765434/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = '8765434' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('8765434', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [8765434/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-1' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-1', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-1/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-1' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-1', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-1/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-12' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-12', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-12/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-12' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-12', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-12/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-12' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-12', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-12/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-12' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-12', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-12/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-13' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-13', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-13/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-13' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-13', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-13/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-13' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-13', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-13/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-13' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-13', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-13/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-14' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-14', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-14/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-14' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-14', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-14/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-14' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-14', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-14/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-14' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-14', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-14/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-15' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-15', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-15/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-15' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-15', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-15/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-16' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-16', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-16/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-16' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-16', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-16/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-17' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-17', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-17/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-17' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-17', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-17/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-18' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-18', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-18/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-18' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-18', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-18/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-19' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-19', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-19/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-19' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-19', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-19/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-2' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-2', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-2/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-2' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-2', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-2/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-20' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-20', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-20/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-20' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-20', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-20/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-22' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-22', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-22/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-22' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-22', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-22/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-22' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-22', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-22/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-22' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-22', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-22/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-23' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-23', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-23/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-23' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-23', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-23/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-24' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-24', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-24/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-24' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-24', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-24/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-24' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-24', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-24/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-25' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-25', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-25/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-25' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-25', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-25/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-27' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-27', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-27/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-27' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-27', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-27/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-28' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-28', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-28/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-28' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-28', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-28/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-29' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-29', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-29/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-29' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-29', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-29/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-29' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-29', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-29/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-29' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-29', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-29/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-30' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-30', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-30/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-30' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-30', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-30/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-31' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-31', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-31/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-31' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-31', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-31/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-32' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-32', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-32/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-32' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-32', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-32/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-33' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-33', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-33/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-33' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-33', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-33/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-34' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-34', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-34/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-34' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-34', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-34/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-35' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-35', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-35/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-35' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-35', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-35/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-36' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-36', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-36/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-36' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-36', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-36/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-36' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-36', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-36/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-36' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-36', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-36/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-4' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-4', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-4/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-4' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-4', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-4/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-4' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-4', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-4/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-4' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-4', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-4/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-5' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-5', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-5/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-5' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-5', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-5/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-5' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-5', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-5/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-5' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-5', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-5/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-6' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-6', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-6/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-6' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-6', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-6/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-6' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-6', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-6/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-6' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-6', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-6/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-7' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-7', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-7/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-7' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-7', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-7/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-8' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-8', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-8/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-8' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-8', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-8/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-9' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-9', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-9/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-9' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-9', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-9/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-9' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-9', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-9/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'caf-9' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('caf-9', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [caf-9/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-1' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-1', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-1/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-1' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-1', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-1/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-1' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-1', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-1/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-1' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-1', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-1/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-10' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-10', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-10/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-10' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-10', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-10/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-10' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-10', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-10/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-10' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-10', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-10/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-12' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-12', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-12/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-12' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-12', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-12/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-12' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-12', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-12/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-12' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-12', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-12/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-13' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-13', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-13/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-13' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-13', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-13/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-13' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-13', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-13/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-13' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-13', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-13/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-14' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-14', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-14/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-14' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-14', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-14/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-14' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-14', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-14/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-14' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-14', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-14/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-15' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-15', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-15/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-15' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-15', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-15/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-16' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-16', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-16/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-16' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-16', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-16/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-17' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-17', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-17/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-17' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-17', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-17/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-17' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-17', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-17/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-17' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-17', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-17/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-19' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-19', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-19/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-19' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-19', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-19/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-2' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-2', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-2/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-2' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-2', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-2/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-2' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-2', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-2/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-2' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-2', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-2/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-20' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-20', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-20/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-20' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-20', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-20/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-20' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-20', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-20/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-21' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-21', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-21/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-21' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-21', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-21/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-21' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-21', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-21/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-21' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-21', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-21/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-23' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-23', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-23/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-23' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-23', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-23/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-23' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-23', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-23/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-24' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-24', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-24/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-24' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-24', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-24/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-24' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-24', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-24/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-25' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-25', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-25/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-25' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-25', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-25/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-25' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-25', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-25/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-25' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-25', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-25/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-26' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-26', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-26/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-26' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-26', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-26/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-27' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-27', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-27/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-27' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-27', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-27/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-27' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-27', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-27/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-27' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-27', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-27/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-28' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-28', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-28/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-28' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-28', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-28/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-28' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-28', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-28/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-28' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-28', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-28/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-29' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-29', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-29/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-29' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-29', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-29/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-29' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-29', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-29/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-29' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-29', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-29/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-3' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-3', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-3/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-3' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-3', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-3/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-3' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-3', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-3/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-30' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-30', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-30/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-30' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-30', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-30/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-30' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-30', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-30/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-30' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-30', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-30/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-31' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-31', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-31/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-31' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-31', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-31/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-32' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-32', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-32/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-32' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-32', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-32/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-32' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-32', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-32/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-32' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-32', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-32/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-33' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-33', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-33/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-33' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-33', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-33/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-33' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-33', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-33/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-33' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-33', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-33/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-34' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-34', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-34/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-34' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-34', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-34/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-34' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-34', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-34/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-34' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-34', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-34/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-35' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-35', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-35/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-35' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-35', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-35/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-35' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-35', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-35/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-36' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-36', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-36/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-36' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-36', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-36/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-37' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-37', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-37/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-37' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-37', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-37/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-37' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-37', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-37/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-37' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-37', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-37/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-38' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-38', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-38/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-38' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-38', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-38/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-38' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-38', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-38/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-38' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-38', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-38/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-39' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-39', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-39/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-39' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-39', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-39/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-39' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-39', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-39/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-39' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-39', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-39/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-40' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-40', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-40/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-40' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-40', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-40/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-6' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-6', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-6/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-6' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-6', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-6/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-6' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-6', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-6/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-6' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-6', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-6/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-7' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-7', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-7/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-7' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-7', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-7/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-7' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-7', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-7/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-7' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-7', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-7/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-8' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-8', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-8/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-8' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-8', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-8/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-8' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-8', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-8/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-8' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-8', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-8/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-9' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-9', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-9/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-9' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-9', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-9/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-9' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-9', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-9/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'res-9' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('res-9', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [res-9/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'TU8263' AND [feature] = N'جلسات خارجية بالهواء الطلق')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('TU8263', N'جلسات خارجية بالهواء الطلق');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [TU8263/جلسات خارجية بالهواء الطلق]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'TU8263' AND [feature] = N'خدمة دفع إلكتروني (بطاقات)')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('TU8263', N'خدمة دفع إلكتروني (بطاقات)');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [TU8263/خدمة دفع إلكتروني (بطاقات)]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'TU8263' AND [feature] = N'مواقف سيارات خاصة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('TU8263', N'مواقف سيارات خاصة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [TU8263/مواقف سيارات خاصة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_features] WHERE [facility_id] = 'TU8263' AND [feature] = N'واي فاي وإنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_features] ([facility_id], [feature]) VALUES ('TU8263', N'واي فاي وإنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_features [TU8263/واي فاي وإنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- restaurant_branches (39 rows)
PRINT N'restaurant_branches';
SET IDENTITY_INSERT dbo.[restaurant_branches] ON;
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 0)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (0, 'res-1', N'المدينة القديمة', N'طرابلس', NULL, N'https://maps.app.goo.gl/YTmvGJy6cVrTinw8A', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [0]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (1, 'res-1', N'السياحية', N'طرابلس', NULL, N'https://maps.app.goo.gl/x7TcfU27EmGEuc4aA', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (2, 'res-1', N'عين زارة', N'طرابلس', NULL, N'https://maps.app.goo.gl/VPE9JE5mJ1AVQwbT9', NULL, NULL, 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (3, 'res-2', N'عين زارة', N'طرابلس', NULL, N'https://maps.app.goo.gl/zGhgjF1LRfauuSZ3A', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (4, 'res-3', N'طريق الشط', N'طرابلس', NULL, N'https://maps.app.goo.gl/QbS2ZVAPKZyC4Lvp8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (5, 'res-5', N'جرابة', N'طرابلس', NULL, N'https://maps.app.goo.gl/neskMULExcKw8v3F9', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 6)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (6, 'caf-1', N'جرابة', N'طرابلس', NULL, N'https://maps.app.goo.gl/N9F3FmiAYFYoqncL8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [6]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 7)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (7, 'caf-1', N'حي الأندلس', N'طرابلس', NULL, N'https://maps.app.goo.gl/WQs99u1khQBLKtMcA', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [7]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 8)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (8, 'caf-1', N'عين زارة', N'طرابلس', NULL, N'https://maps.app.goo.gl/GaXerMeJjiRWf8Jf8', NULL, NULL, 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [8]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 9)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (9, 'caf-1', N'غوط الشعال', N'طرابلس', NULL, N'https://maps.app.goo.gl/8u4UQBMFN9N2ZJyh9', NULL, NULL, 4);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [9]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 10)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (10, 'caf-3', N'جنزور', N'طرابلس', NULL, N'https://maps.app.goo.gl/UP8G9eu1WNLThPaP6', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [10]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 11)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (11, 'caf-3', N'حي دمشق', N'طرابلس', NULL, N'https://maps.app.goo.gl/1Nuy4UFW5mXkhegH8', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [11]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 12)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (12, 'caf-3', N'حي الأندلس', N'طرابلس', NULL, N'https://maps.app.goo.gl/P2QTV4gxvTSwZGGM9', NULL, NULL, 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 13)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (13, 'caf-3', N'فينيسيا', N'بنغازي', NULL, N'https://maps.app.goo.gl/ZSMH88yWekH4oNLA9', NULL, NULL, 4);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 14)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (14, 'caf-3', N'حي السلام', N'بنغازي', NULL, N'https://maps.app.goo.gl/1LUDbfG2t4WVnq7BA', NULL, NULL, 5);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 15)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (15, 'caf-3', N'فرع يدر', N'مصراتة', NULL, N'https://maps.app.goo.gl/26P8Y6w1wEeFu7Ue6', NULL, NULL, 6);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 16)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (16, 'caf-5', N'جرابة-بن عاشور', N'طرابلس', NULL, N'https://maps.app.goo.gl/QAyuEzK9uSD4r6nn6', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 17)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (17, 'caf-5', N'سوق الجمعه', N'طرابلس', NULL, N'https://maps.app.goo.gl/kp7YRjMhZZqvgv9ZA', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 18)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (18, 'res-9', N'فرع النوفلين', N'طرابلس', NULL, N'https://maps.app.goo.gl/oTkRWAULsiiFXupZ8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 19)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (19, 'res-9', N'فرع مصراته', N'مصراتة', NULL, N'https://maps.app.goo.gl/Zp3YAuRUqYudSN518', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 20)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (20, 'caf-7', N'فرع تاجورا', N'تاجوراء', NULL, N'https://maps.app.goo.gl/Ua78PsdCgaj6xb3b6', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 21)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (21, 'caf-7', N'فرع جرابه', N'طرابلس', NULL, N'https://maps.app.goo.gl/tDTicab1Ygy3bc7b9', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 22)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (22, 'caf-7', N'فرع عين زارة', N'طرابلس', NULL, N'https://maps.app.goo.gl/oCAym7nBvPXh6p139', NULL, NULL, 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 23)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (23, 'caf-8', N'فرع جرابة', N'طرابلس', NULL, N'https://maps.app.goo.gl/dUCVBYCFvnAQM7Ze6', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [23]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 24)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (24, 'res-11', N'فرع مصراته', N'مصراتة', NULL, N'https://maps.app.goo.gl/yYFQBjfLT4SHcCJx8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [24]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 25)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (25, 'caf-9', N'فرع بالعون', N'بنغازي', NULL, N'https://maps.app.goo.gl/7p7C9JEMYx9AzD5k7', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [25]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 26)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (26, 'caf-9', N'فرع 204', N'بنغازي', NULL, N'https://maps.app.goo.gl/t1D4KUhcxvGrCrc9A', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [26]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 27)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (27, 'caf-14', N'فرع طرابلس', N'طرابلس', NULL, N'https://maps.app.goo.gl/xHyHKu2LKE8t8zHB7', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [27]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 28)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (28, 'caf-14', N'فرع الداقادوسكا', N'بنغازي', NULL, N'https://maps.app.goo.gl/ddyrDAPAe4v2oGMz7', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [28]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 29)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (29, 'caf-15', N'الفرع التاني', N'بنغازي', NULL, N'https://maps.app.goo.gl/gs9MpXruRJCLSGhe8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [29]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 30)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (30, 'caf-17', N'فرع شحات', N'شحات', NULL, N'https://maps.app.goo.gl/CHbhA6Zr4QBKytPTA', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [30]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 31)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (31, 'caf-17', N'فرع تاجورا', N'تاجوراء', NULL, N'https://maps.app.goo.gl/p7XuM7mgoQCAcLJS7', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [31]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 32)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (32, 'caf-19', N'فرع بني وليد', N'بني وليد', NULL, N'https://maps.app.goo.gl/MwXCM7qDzNvS3NzVA', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [32]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 33)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (33, 'res-29', N'شوايا البيضاء', N'البيضاء', NULL, N'https://maps.app.goo.gl/kGg4X2eXwoP9Gy1c8', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [33]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 34)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (34, 'caf-32', N'فرع طبرق', N'طبرق', NULL, N'https://maps.app.goo.gl/EiimXHc6c2xqMSpDA', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [34]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 35)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (35, 'res-29', N'شوايا مصراته', N'مصراتة', NULL, N'https://maps.app.goo.gl/7xQrCrkd5bBYhoMG9', NULL, NULL, 2);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [35]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 36)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (36, 'res-29', N'شوايا بنغازي', N'بنغازي', NULL, N'https://maps.app.goo.gl/CDBtBXRR9xLCkZCy6', NULL, NULL, 3);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [36]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 37)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (37, 'caf-33', N'فرع يـدر - جزيرة الدم', N'مصراتة', NULL, N'https://maps.app.goo.gl/7jjdQBrN5Q1F1p2s6', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [37]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[restaurant_branches] WHERE [branch_id] = 38)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[restaurant_branches] ([branch_id], [facility_id], [branch_name], [city], [address], [google_maps_url], [phone_number], [working_hours], [branch_order]) VALUES (38, 'res-38', N'Alanya grill ألانيا قريل مصراتة', N'بنغازي', NULL, N'https://maps.app.goo.gl/fBNWwWj72d49Gqc26', NULL, NULL, 1);
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped restaurant_branches [38]: ' + ERROR_MESSAGE();
 END CATCH
END
SET IDENTITY_INSERT dbo.[restaurant_branches] OFF;

-- ---- malls (14 rows)
PRINT N'malls';
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mail-13')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mail-13', N'فيرست مول', N'طرابلس', N'0917654434', N'فيرست مول ليبيا هو مركز تجاري وترفيهي حديث يقع في منطقة المدينة الرياضية بمدينة طرابلس، ويضم مجموعة متنوعة من المحلات التجارية والعلامات العالمية، إلى جانب المطاعم والمقاهي والعيادات الطبية وقاعات المناسبات، مما يجعله وجهة متكاملة للتسوق والخدمات والترفيه.', N'09:00', N'00:00', 69, 3, N'https://maps.app.goo.gl/NWAR1NLm6x7cKqKt8', N'نشط', '20261216', '20271222', '2026-12-16T12:44:36.883');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mail-13]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-12')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-12', N'عين زارة مول', N'طرابلس', N'0915712828', N'عين زارة مول هو مركز تجاري وترفيهي في مدينة طرابلس، يوفر للزوار تجربة متنوعة من التسوق والترفيه، ويضم محلات تجارية ومطاعم ومقاهي ومرافق ترفيهية للعائلات.', N'00:00', N'23:59', 70, 2, N'https://www.google.com/maps/place/%D8%B9%D9%8A%D9%86+%D8%B2%D8%A7%D8%B1%D8%A9+%D9%85%D9%88%D9%84%E2%80%AD/@32.8044628,13.2827309,17z/data=!3m1!4b1!4m6!3m5!1s0x13a897f9b2999ef9:0xb4b6ed50c2ed30f2!8m2!3d32.8044628!4d13.280156!16s%2Fg%2F11krpr0r2c?entry=ttu&g_ep=EgoyMDI2MTIxMy4wIKXMDSoASAFQAw%3D%3D', N'نشط', '20261216', '20281231', '2026-12-16T10:28:29.757');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-12]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-14')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-14', N'بانوراما مول', N'طرابلس', N'0915674432', N'هو مركز تجاري وترفيهي في مدينة طرابلس، يضم مجموعة من المحلات التجارية والمطاعم والمقاهي، ويوفر للزوار أجواء مناسبة للتسوق والترفيه وقضاء أوقات ممتعة مع العائلة.', N'11:00', N'23:00', 27, 3, N'https://maps.app.goo.gl/ZGZ4RPPifpkRjgq77', N'نشط', '20261216', '20271222', '2026-12-16T14:03:21.067');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-14]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-15')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-15', N'City Mall', N'طرابلس', N'0924569988', N'مركز تجاري يقع في منطقة الدريبي بمدينة طرابلس، ويضم مجموعة متنوعة من المحلات التجارية المتخصصة في الملابس والأحذية والعطور والإلكترونيات والمواد المنزلية، ويُعد وجهة مناسبة للتسوق وتلبية احتياجات الزوار.', N'09:00', N'23:00', 210, 2, N'https://maps.app.goo.gl/naxq6VcFc2kLpXzM8', N'نشط', '20261216', '20271212', '2026-12-16T14:25:54.770');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-15]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-16')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-16', N'HT مول', N'طرابلس', N'0910024342', N'مركز تجاري وترفيهي يقع في منطقة سوق الجمعة بمدينة طرابلس، ويضم حوالي 250 علامة تجارية ومحلات متنوعة، بالإضافة إلى المطاعم والمقاهي وأماكن الألعاب والترفيه، مما يجعله وجهة مناسبة للتسوق والتنزه العائلي.', N'09:00', N'01:00', 100, 5, N'https://www.google.com/maps/place/%D8%A7%D8%AA%D8%B4+%D8%AA%D9%8A+%D9%85%D9%88%D9%84%E2%80%AD/@32.8883134,13.2410497,17z/data=!3m1!4b1!4m6!3m5!1s0x13a893b205dc935b:0xbc18f634247c6d4a!8m2!3d32.8883134!4d13.2410497!16s%2Fg%2F11rx4ww_vz?entry=ttu&g_ep=EgoyMDI2MTIxMy4wIKXMDSoASAFQAw%3D%3D', N'نشط', '20261216', '20281231', '2026-12-16T14:40:59.937');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-16]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-17')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-17', N'مول اوف بنغازي', N'بنغازي', N'0910343223', N'مركز تجاري وترفيهي عائلي على الطريق الدائري في بنغازي، يضم متاجر ومطاعم ومقاهي وألعاب أطفال وحديقة حيوان.', N'10:00', N'12:00', 70, 2, N'https://www.google.com/maps/place//data=!4m2!3m1!1s0x138305a21b7db2b3:0xab3b0d1401e687da?entry=gemini&utm_source=gemini&utm_campaign=gem-default', N'نشط', '20261218', '20271231', '2026-12-18T00:32:34.630');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-17]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-18')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-18', N'ليبيا مول', N'بنغازي', N'0925446676', N'مركزاً تجارياً وترفيهياً عائلياً متعدد الطوابق على الطريق الدائري الرابع في مدينة بنغازي، ويجمع بين التسوق وتناول الطعام والأنشطة الترفيهية.', N'09:00', N'12:00', 250, 3, N'https://maps.app.goo.gl/SRSb5qg2S7WjtuKx9?g_st=ac', N'نشط', '20261218', '20271231', '2026-12-18T00:37:30.927');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-18]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-19')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-19', N'دوجال مول', N'بنغازي', N'0917667754', N'مركز تسوق عائلي مغلق ومكيّف على الطريق الدائري الرابع في بنغازي، يضم متاجر للملابس والأحذية والكتب وألعاب الأطفال، إضافةً إلى مطعم ومقاهٍ.', N'10:00', N'22:00', 39, 3, N'https://maps.app.goo.gl/dBFQYu7aBMZcMiB47?g_st=ac', N'نشط', '20261218', '20270312', '2026-12-18T00:44:15.383');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-19]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-20')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-20', N'منارة مول', N'مصراتة', N'0927878665', N'مركزاً تجارياً وعائلياً في مدينة مصراتة، يجمع بين التسوق اليومي والمواد الغذائية والمطاعم والمقاهي والمساحات العائلية.', N'09:00', N'23:00', 32, 2, N'https://maps.app.goo.gl/usa37o6VjfPdrnTf6?g_st=ac', N'نشط', '20261218', '20271231', '2026-12-18T00:58:20.067');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-20]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-21')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-21', N'سكاي مول', N'البيضاء', N'0928775433', N'مجمعاً تجارياً وترفيهياً عائلياً على الطريق الدائري في مدينة البيضاء، ويجمع بين التسوق وتناول الطعام والترفيه.', N'10:00', N'12:00', 54, 3, N'https://maps.app.goo.gl/8LwdVGtFwTBP4kRp7?g_st=ac', N'نشط', '20261218', NULL, '2026-12-18T01:17:22.147');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-21]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-22')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-22', N'البازه مول', N'زليتن', N'0912228844', N'مركز تجاري يقع في شارع البازة بمدينة زليتن، ويُعد وجهة مناسبة للتسوق والتنزه العائلي. يضم مجموعة متنوعة من المحلات التجارية', N'09:00', N'01:00', 39, 3, N'https://maps.app.goo.gl/G4qZhyAquinJxSok6?g_st=ac', N'نشط', '20261218', '20271231', '2026-12-18T01:50:33.183');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-22]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-23')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-23', N'دبلوماسي مول', N'طرابلس', N'0912990002', N'لمراكز التجارية والترفيهية المعروفة في منطقة عين زارة بمدينة طرابلس، ويتميز بتوفير تجربة متكاملة تجمع بين التسوق والترفيه العائلي. يضم المول مجموعة متنوعة من المحلات التجارية', N'09:00', N'12:00', 134, 1, N'https://maps.app.goo.gl/v82rEUe57YQgsdH59?g_st=ac', N'نشط', '20261218', '20271231', '2026-12-18T01:56:07.283');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-23]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-24')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-24', N'الجوهرة مول', N'صبراتة', N'0929500090', N'مركز تجاري يقع في مدينة صبراتة بمنطقة دحمان على الطريق الساحلي، مقابل الرفاهية مول. يضم مجموعة متنوعة من المحلات التجارية', N'10:00', N'01:00', 75, 3, N'https://maps.app.goo.gl/zpQgvvCDa2HetXKw7', N'نشط', '20261218', '20271231', '2026-12-18T02:24:50.040');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-24]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[malls] WHERE [mall_id] = N'mall-25')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[malls] ([mall_id], [mall_name], [city], [phone_number], [description], [opening_time], [closing_time], [stores_count], [floors_count], [google_maps_url], [partnership_status], [contract_start_date], [contract_end_date], [created_at]) VALUES (N'mall-25', N'البكوش مول', N'البيضاء', NULL, NULL, N'10:00', N'00:00', 30, NULL, NULL, N'نشط', '20261221', '20270630', '2026-12-21T02:16:45.983');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped malls [mall-25]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- mall_photos (64 rows)
PRINT N'mall_photos';
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mail-13' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mail-13', 1, N'/uploads/malls/mall-mail-13-1-1797417876385.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mail-13/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mail-13' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mail-13', 2, N'/uploads/malls/mall-mail-13-2-1797417876520.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mail-13/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mail-13' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mail-13', 3, N'/uploads/malls/mall-mail-13-3-1797417876632.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mail-13/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mail-13' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mail-13', 4, N'/uploads/malls/mall-mail-13-4-1797417876771.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mail-13/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mail-13' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mail-13', 5, N'/uploads/malls/mall-mail-13-5-1797417876883.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mail-13/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-12' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-12', 1, N'/uploads/malls/mall-mall-12-1-1797409706890.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-12/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-12' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-12', 2, N'/uploads/malls/mall-mall-12-2-1797409708042.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-12/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-12' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-12', 3, N'/uploads/malls/mall-mall-12-3-1797409709189.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-12/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-12' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-12', 4, N'/uploads/malls/mall-mall-12-4-1797409709739.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-12/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-14' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-14', 1, N'/uploads/malls/mall-mall-14-1-1797422600532.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-14/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-14' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-14', 2, N'/uploads/malls/mall-mall-14-2-1797422600653.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-14/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-14' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-14', 3, N'/uploads/malls/mall-mall-14-3-1797422600788.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-14/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-14' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-14', 4, N'/uploads/malls/mall-mall-14-4-1797422600894.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-14/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-14' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-14', 5, N'/uploads/malls/mall-mall-14-5-1797422601054.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-14/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-15' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-15', 1, N'/uploads/malls/mall-mall-15-1-1797423954497.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-15/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-15' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-15', 2, N'/uploads/malls/mall-mall-15-2-1797423954575.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-15/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-15' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-15', 3, N'/uploads/malls/mall-mall-15-3-1797423954637.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-15/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-15' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-15', 4, N'/uploads/malls/mall-mall-15-4-1797423954709.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-15/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-15' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-15', 5, N'/uploads/malls/mall-mall-15-5-1797423954764.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-15/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-16' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-16', 1, N'/uploads/malls/mall-mall-16-1-1797424855054.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-16/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-16' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-16', 2, N'/uploads/malls/mall-mall-16-2-1797424855730.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-16/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-16' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-16', 3, N'/uploads/malls/mall-mall-16-3-1797424856937.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-16/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-16' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-16', 4, N'/uploads/malls/mall-mall-16-4-1797424858721.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-16/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-16' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-16', 5, N'/uploads/malls/mall-mall-16-5-1797424859886.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-16/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-17' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-17', 1, N'/uploads/malls/mall-mall-17-1-1797546754122.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-17/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-17' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-17', 2, N'/uploads/malls/mall-mall-17-2-1797546754236.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-17/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-17' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-17', 3, N'/uploads/malls/mall-mall-17-3-1797546754348.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-17/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-17' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-17', 4, N'/uploads/malls/mall-mall-17-4-1797546754458.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-17/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-17' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-17', 5, N'/uploads/malls/mall-mall-17-5-1797546754628.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-17/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-18' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-18', 1, N'/uploads/malls/mall-mall-18-1-1797547050438.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-18/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-18' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-18', 2, N'/uploads/malls/mall-mall-18-2-1797547050533.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-18/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-18' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-18', 3, N'/uploads/malls/mall-mall-18-3-1797547050680.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-18/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-18' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-18', 4, N'/uploads/malls/mall-mall-18-4-1797547050849.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-18/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-18' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-18', 5, N'/uploads/malls/mall-mall-18-5-1797547050926.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-18/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-19' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-19', 1, N'/uploads/malls/mall-mall-19-1-1797547454962.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-19/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-19' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-19', 2, N'/uploads/malls/mall-mall-19-2-1797547455056.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-19/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-19' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-19', 3, N'/uploads/malls/mall-mall-19-3-1797547455153.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-19/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-19' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-19', 4, N'/uploads/malls/mall-mall-19-4-1797547455249.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-19/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-19' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-19', 5, N'/uploads/malls/mall-mall-19-5-1797547455380.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-19/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-20' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-20', 1, N'/uploads/malls/mall-mall-20-1-1797548299616.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-20/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-20' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-20', 2, N'/uploads/malls/mall-mall-20-2-1797548299785.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-20/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-20' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-20', 3, N'/uploads/malls/mall-mall-20-3-1797548299931.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-20/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-20' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-20', 4, N'/uploads/malls/mall-mall-20-4-1797548300062.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-20/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-21' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-21', 1, N'/uploads/malls/mall-mall-21-1-1797549441843.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-21/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-21' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-21', 2, N'/uploads/malls/mall-mall-21-2-1797549441995.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-21/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-21' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-21', 3, N'/uploads/malls/mall-mall-21-3-1797549442143.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-21/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-22' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-22', 1, N'/uploads/malls/mall-mall-22-1-1797551432619.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-22/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-22' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-22', 2, N'/uploads/malls/mall-mall-22-2-1797551432772.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-22/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-22' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-22', 3, N'/uploads/malls/mall-mall-22-3-1797551432941.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-22/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-22' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-22', 4, N'/uploads/malls/mall-mall-22-4-1797551433035.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-22/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-22' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-22', 5, N'/uploads/malls/mall-mall-22-5-1797551433181.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-22/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-23' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-23', 1, N'/uploads/malls/mall-mall-23-1-1797551766793.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-23/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-23' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-23', 2, N'/uploads/malls/mall-mall-23-2-1797551766917.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-23/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-23' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-23', 3, N'/uploads/malls/mall-mall-23-3-1797551767043.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-23/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-23' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-23', 4, N'/uploads/malls/mall-mall-23-4-1797551767148.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-23/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-23' AND [photo_order] = 5)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-23', 5, N'/uploads/malls/mall-mall-23-5-1797551767280.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-23/5]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-24' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-24', 1, N'/uploads/malls/mall-mall-24-1-1797553489786.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-24/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-24' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-24', 2, N'/uploads/malls/mall-mall-24-2-1797553489919.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-24/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-24' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-24', 3, N'/uploads/malls/mall-mall-24-3-1797553490013.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-24/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-24' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-24', 4, N'/uploads/malls/mall-mall-24-4-1797553490038.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-24/4]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-25' AND [photo_order] = 1)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-25', 1, N'/uploads/malls/mall-mall-25-1-1797812205592.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-25/1]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-25' AND [photo_order] = 2)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-25', 2, N'/uploads/malls/mall-mall-25-2-1797812205735.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-25/2]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-25' AND [photo_order] = 3)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-25', 3, N'/uploads/malls/mall-mall-25-3-1797812205804.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-25/3]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_photos] WHERE [mall_id] = N'mall-25' AND [photo_order] = 4)
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_photos] ([mall_id], [photo_order], [photo_url]) VALUES (N'mall-25', 4, N'/uploads/malls/mall-mall-25-4-1797812205980.jpg');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_photos [mall-25/4]: ' + ERROR_MESSAGE();
 END CATCH
END

-- ---- mall_services (152 rows)
PRINT N'mall_services';
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'صراف آلي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'صراف آلي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/صراف آلي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mail-13' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mail-13', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mail-13/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'سينما')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'سينما');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/سينما]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-12' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-12', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-12/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-14' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-14', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-14/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-15' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-15', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-15/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-16' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-16', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-16/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'صراف آلي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'صراف آلي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/صراف آلي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-17' AND [service] = N'نادٍ رياضي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-17', N'نادٍ رياضي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-17/نادٍ رياضي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'صراف آلي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'صراف آلي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/صراف آلي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-18' AND [service] = N'نادٍ رياضي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-18', N'نادٍ رياضي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-18/نادٍ رياضي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-19' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-19', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-19/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'صراف آلي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'صراف آلي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/صراف آلي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-20' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-20', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-20/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'صراف آلي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'صراف آلي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/صراف آلي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-21' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-21', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-21/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مداخل لذوي الإعاقة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مداخل لذوي الإعاقة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مداخل لذوي الإعاقة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-22' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-22', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-22/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'سينما')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'سينما');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/سينما]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-23' AND [service] = N'نادٍ رياضي')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-23', N'نادٍ رياضي');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-23/نادٍ رياضي]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'ألعاب أطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'ألعاب أطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/ألعاب أطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'إلكترونيات وهواتف')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'إلكترونيات وهواتف');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/إلكترونيات وهواتف]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'إنترنت مجاني')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'إنترنت مجاني');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/إنترنت مجاني]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'صيدلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'صيدلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/صيدلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'مجوهرات وعطور')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'مجوهرات وعطور');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/مجوهرات وعطور]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'مصاعد وسلالم متحركة')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'مصاعد وسلالم متحركة');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/مصاعد وسلالم متحركة]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'مصلى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'مصلى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/مصلى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-24' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-24', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-24/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'دورات مياه')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'دورات مياه');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/دورات مياه]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'سوبرماركت')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'سوبرماركت');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/سوبرماركت]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'غرفة رعاية الأطفال')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'غرفة رعاية الأطفال');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/غرفة رعاية الأطفال]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'محلات أزياء')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'محلات أزياء');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/محلات أزياء]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'مطاعم ومقاهٍ')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'مطاعم ومقاهٍ');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/مطاعم ومقاهٍ]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'مقهى')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'مقهى');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/مقهى]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'مواد منزلية')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'مواد منزلية');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/مواد منزلية]: ' + ERROR_MESSAGE();
 END CATCH
END
IF NOT EXISTS (SELECT 1 FROM dbo.[mall_services] WHERE [mall_id] = N'mall-25' AND [service] = N'مواقف سيارات')
BEGIN
 BEGIN TRY
  INSERT INTO dbo.[mall_services] ([mall_id], [service]) VALUES (N'mall-25', N'مواقف سيارات');
  SET @added += 1;
END TRY
BEGIN CATCH
  SET @skipped += 1; PRINT N'  skipped mall_services [mall-25/مواقف سيارات]: ' + ERROR_MESSAGE();
 END CATCH
END

PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of 937.';
SET NOEXEC OFF;
