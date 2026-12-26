# تغييرات قاعدة البيانات (ديسمبر 2026)

هذا الملف يشرح الجداول والحقول التي أُضيفت أو تغيّرت في `DelniDB` منذ 14 ديسمبر 2026، حتى تعرفي ما الجديد قبل أن تعملي على أي جزء منها.

## قبل أن تبدئي

بعد سحب آخر نسخة من GitHub، شغّلي داخل مجلد `delni-backend`:

```
php artisan migrate
```

الأمر يضيف الجداول الجديدة وينقل البيانات القديمة إليها تلقائياً، ولا يحذف أي بيانات. أخذنا نسخة احتياطية قبل تشغيله على قاعدتنا، ويُفضّل أن تأخذي نسخة من قاعدتك أيضاً.

---

## 1. المولات والمراكز التجارية

**الملف:** `2026_12_14_000000_create_malls_tables.php`

### جدول `malls`
| الحقل | النوع | ملاحظة |
|---|---|---|
| `mall_id` | نص (50) | المفتاح الأساسي (رقم القيد) |
| `mall_name` | نص (200) | اسم المول |
| `city` | نص | المدينة (حُذف `address` و`hours_note` و`discount_percentage` في 20 ديسمبر، انظري القسم 10) |
| `phone_number` | نص (20) | اختياري |
| `description` | نص طويل | نبذة |
| `opening_time`، `closing_time` | نص (5) | بصيغة `10:00` |
| `closed_day` | نص (20) | يوم الإغلاق الأسبوعي، وفارغ يعني مفتوح كل الأيام |
| `stores_count`، `floors_count` | رقم | عدد المحلات والطوابق |
| `google_maps_url` | نص (500) | رابط الخريطة، ومنه تُحسب المسافة عن السائح |
| `partnership_status` | نص | `نشط` أو `موقوف` |
| `contract_start_date`، `contract_end_date` | تاريخ | مدة العقد |
| `created_at` | وقت | |

صور المول ليست في هذا الجدول، بل في `mall_photos` (انظري القسم 4).

### جدول `mall_services`
خدمات المول (سينما، مواقف سيارات، صراف آلي…)، صف لكل خدمة.
| الحقل | ملاحظة |
|---|---|
| `mall_id` | يرتبط بـ `malls` |
| `service` | اسم الخدمة |

المفتاح الأساسي هو (`mall_id`, `service`)، فلا تتكرر الخدمة للمول نفسه.

---

## 2. الفعاليات والتذاكر

**الملف:** `2026_12_15_000000_create_events_tables.php`

### جدول `events`
| الحقل | ملاحظة |
|---|---|
| `event_id` | المفتاح الأساسي |
| `title`، `event_type`، `description` | الاسم والنوع (معرض، مهرجان، حفل…) والوصف |
| `city`، `venue_name`، `google_maps_url` | المكان (حُذف `address` في 18 ديسمبر، انظري القسم 8) |
| `start_date`، `end_date` | مدة الفعالية |
| `opening_time`، `closing_time`، `closed_day` | المواعيد اليومية |
| `organizer_id` | يرتبط بـ `event_organizers` (القسم 4) |
| `proposed_discount` | الخصم الذي اقترحته الجهة |
| `discount_percentage` | الخصم الذي اعتمده الأدمن |
| `sells_tickets` | هل تُباع تذاكرها عبر دلّني |
| `status` | `بانتظار المراجعة` أو `منشور` أو `مرفوض` أو `موقوف` |
| `rejection_reason`، `admin_notes` | سبب الرفض وملاحظات الأدمن |
| `show_on_home` | هل تظهر في الصفحة الرئيسية |
| `checkin_code` | رمز خاص برابط تأكيد الدخول الذي يُرسل للجهة (فريد) |
| `created_at`، `reviewed_at` | وقت الطلب ووقت المراجعة |

### جدول `event_ticket_types`
أنواع التذاكر لكل فعالية (كبار، أطفال…).
| الحقل | ملاحظة |
|---|---|
| `ticket_type_id` | مفتاح تلقائي |
| `event_id` | يرتبط بـ `events` |
| `name`، `price` | الاسم والسعر قبل الخصم |
| `capacity_per_day` | عدد التذاكر المتاحة في اليوم |

### جدول `event_ticket_orders`
طلب حجز التذاكر للسائح.
| الحقل | ملاحظة |
|---|---|
| `order_id` | المفتاح الأساسي، وهو رقم التذكرة الذي يظهر للسائح |
| `event_id` | يرتبط بـ `events` |
| `tourist_id` | يرتبط بـ `tourists` |
| `visit_date` | يوم الزيارة |
| `discount_percentage`، `total_price` | الخصم والمبلغ بعد الخصم |
| `payment_status` | `unpaid` أو `paid` (الدفع نقداً عند الدخول) |
| `order_status` | `مؤكدة` أو `ملغاة من السائح` |
| `checked_in_at` | وقت تأكيد الدخول |
| `created_at` | |

عدد التذاكر والمبلغ قبل الخصم لا يُخزّنان، بل يُحسبان من تفاصيل الطلب.

### جدول `event_ticket_order_items`
تفاصيل كل طلب: كم تذكرة من كل نوع.
| الحقل | ملاحظة |
|---|---|
| `order_id` | يرتبط بـ `event_ticket_orders` |
| `ticket_type_id` | يرتبط بـ `event_ticket_types` |
| `quantity`، `unit_price` | العدد وسعر التذكرة وقت الحجز |

---

## 3. تتبّع الحافلة أثناء الرحلة

**الملف:** `2026_12_16_000001_create_vehicle_live_positions_table.php`

### جدول `vehicle_live_positions`
آخر موقع لكل حافلة ما دامت في الطريق. صف واحد لكل مركبة، ولا يُحفظ سجل للمواقع السابقة، ويُحذف الصف عند انتهاء الرحلة.
| الحقل | ملاحظة |
|---|---|
| `plate_number` | المفتاح الأساسي، ويرتبط بـ `vehicles` |
| `driver_license_number` | يرتبط بـ `drivers` |
| `latitude`، `longitude` | الموقع |
| `speed_kmh`، `heading`، `accuracy_m` | السرعة والاتجاه ودقة الموقع |
| `recorded_at` | وقت إرسال الموقع |

---

## 4. التطبيع (Normalization) والعلاقات

**الملف:** `2026_12_16_000000_normalize_repeating_groups_and_relations.php`

كانت بعض الجداول تخزّن عدة قيم في أعمدة متكررة (مثل `photo_1` إلى `photo_5`). نُقلت هذه القيم إلى جداول مستقلة، صف لكل قيمة، ونُقلت البيانات الموجودة قبل حذف الأعمدة القديمة.

### الصور: صف لكل صورة
| الجدول الجديد | يرتبط بـ | حلّ محل الأعمدة |
|---|---|---|
| `daily_trip_photos` | `daily_trips` | `photo_1`…`photo_5` |
| `multi_day_trip_photos` (كان `weekly_trip_photos`) | `multi_day_trips` | `photo_1`…`photo_5` |
| `hotel_photos` | `hotels` | `hotel_photo_1`…`hotel_photo_5` |
| `restaurant_photos` | `restaurants_cafes` | `facility_image_1`…`facility_image_5` |
| `mall_photos` | `malls` | `mall_image_1`…`mall_image_5` |
| `event_photos` | `events` | `cover_image`، `image_2`…`image_4` |

حقول كل جدول صور: معرّف المالك (مثل `hotel_id`)، و`photo_order` (ترتيب الصورة، والصورة 1 هي الرئيسية)، و`photo_url`.

**مهم:** الـ API ما زال يرسل الصور بالأسماء القديمة (`photo_1`، `hotel_photo_1`…)، فلا تحتاج الواجهات والتطبيق أي تعديل. الربط موجود في `app/Support/PhotoSlots.php` وفي `app/Models/Concerns/HasPhotoSlots.php`.

### لغات المرشد: جدول `guide_languages`
| الحقل | ملاحظة |
|---|---|
| `license_number` | يرتبط بـ `tour_guides` |
| `language_code` | `en` أو `fr` أو `it` |

حلّ محل الأعمدة `speaks_english` و`speaks_french` و`speaks_italian` في `tour_guides`. والـ API ما زال يرسلها بالأسماء القديمة (`app/Models/Concerns/HasGuideLanguages.php`).

### الجهات المنظِّمة: جدول `event_organizers`
| الحقل | ملاحظة |
|---|---|
| `organizer_id` | مفتاح تلقائي |
| `organizer_name`، `organizer_type` | الاسم والنوع (جهة حكومية، شركة خاصة، جمعية أهلية، فرد) |
| `contact_person`، `contact_phone`، `contact_email` | بيانات التواصل |
| `license_number` | رقم الترخيص |
| `created_at` | |

كانت بيانات الجهة تتكرر في كل فعالية. صارت تُحفظ مرة واحدة، والفعالية تحمل `organizer_id` فقط.

### علاقات أُضيفت أو صُحّحت
- `event_ticket_orders.tourist_id` ← `tourists.tourist_id`
- `daily_trip_cancelled_dates.daily_trip_id` ← `daily_trips.daily_trip_id`
- حُذف مفتاح أجنبي مكرر على `drivers.assigned_vehicle_plate`.

---

## 5. حقول أُضيفت قبل ذلك (سياسة الاحتفاظ بالبيانات)

| الجدول | الحقل | الاستخدام |
|---|---|---|
| `tourists` | `last_login_at` | آخر تسجيل دخول |
| `tourists` | `inactivity_warned_at` | وقت إنذار الحساب الخامل |
| `tourists` | `deactivated_at` | وقت تعطيل الحساب |
| `tour_guides` | `rejected_at` | وقت رفض طلب المرشد |

---

## 6. سلوك جديد بلا تغيير في الجداول: العقود المنتهية

- عند انتهاء عقد فندق أو مطعم أو مول (`contract_end_date` اليوم أو قبله)، تتحول حالته تلقائياً إلى `موقوف`، ويصل للأدمن إشعار واحد بذلك. يتولى هذا `app/Support/ContractExpiryAlerts.php`.
- القوائم العامة (`GET /hotels` و`/restaurants` و`/malls`) لا تعرض المكان الموقوف ولا المكان المنتهي عقده، في المنصة والتطبيق.
- لوحة الأدمن تطلب القائمة كاملة بـ `?all=1`.
- عندما يجدد الأدمن العقد بتاريخ جديد بعد اليوم، يعود المكان `نشط` تلقائياً.
- شركات النقل لا تُوقف تلقائياً، لأن مركباتها قد تكون مسندة لرحلات قادمة، فيبقى قرارها للأدمن.

## 7. تغيير أسماء جداول الرحلات الأسبوعية إلى «متعددة الأيام»

صار اسم «الرحلات الأسبوعية» في الواجهات «رحلات متعددة الأيام»، فغيّرنا أسماء جداولها في قاعدة البيانات لتطابق ذلك. الملف المسؤول هو `2026_12_17_000000_rename_weekly_trip_tables_to_multi_day.php`، ويستخدم `sp_rename`، فتبقى البيانات والمفاتيح والعلاقات كما هي.

| الاسم القديم | الاسم الجديد |
|---|---|
| `weekly_trips` | `multi_day_trips` |
| `bookings_weekly` | `bookings_multi_day` |
| `offers_weekly_trips` | `offers_multi_day_trips` |
| `reviews_weekly_trips` | `reviews_multi_day_trips` |
| `favorite_weekly_trips` | `favorite_multi_day_trips` |
| `places_trip_weekly` | `places_trip_multi_day` |
| `hotels_trip_weekly` | `hotels_trip_multi_day` |
| `restaurants_trip_weekly` | `restaurants_trip_multi_day` |
| `weekly_trip_stations` | `multi_day_trip_stations` |
| `weekly_trip_photos` | `multi_day_trip_photos` |

ما لم يتغير:
- **أسماء الأعمدة** مثل `weekly_trip_id` و`booking_weekly_id` و`offer_weekly_id`، وأسماء الموديلات مثل `WeeklyTrip`.
- **روابط الـ API ومفاتيح JSON** مثل `/trips/weekly` و`weekly_trip_id`، فلا تحتاج المنصة ولا التطبيق أي تعديل.

إذا كتبتِ استعلاماً بـ `DB::table(...)`، فاستخدمي الأسماء الجديدة. الأسماء القديمة لم تعد موجودة.

إذا كانت قاعدتك لا تسجّل الـ migrations القديمة (فيفشل `php artisan migrate` بخطأ «There is already an object named 'users'»)، فشغّلي هذا الملف وحده:

```
php artisan migrate --path=database/migrations/2026_12_17_000000_rename_weekly_trip_tables_to_multi_day.php
```

## 8. حذف حقل «العنوان» من الفعاليات (18 ديسمبر)

حُذف العمود `address` من جدول `events`، ومعه حقل «العنوان» في نموذج طلب الفعالية، لأن اسم المكان والمدينة ورابط الخريطة تكفي لتحديد مكان الفعالية. كان العمود فارغاً عند حذفه.

شغّلي `delniDatabase/upgrade_2026-12-18.sql` مرة واحدة على `DelniDB`، أو هذا الأمر وحده من داخل `delni-backend`:

```
php artisan migrate --path=database/migrations/2026_12_18_000000_drop_address_from_events.php
```

## 9. خط سير الرحلة: المدن بالترتيب (19 ديسمبر)

جدولان جديدان، صف لكل مدينة، بالترتيب الذي تمر به الرحلة. يكتبها الأدمن في حقل «خط سير الرحلة» عند إنشاء الرحلة أو تعديلها، وتظهر في صفحة الرحلة تحت خريطة المسار هكذا: «طرابلس ← غريان ← غدامس».

| الجدول | يرتبط بـ | الحقول |
|---|---|---|
| `daily_trip_cities` | `daily_trips` | `daily_trip_id`، `city_order`، `city_name` |
| `multi_day_trip_cities` | `multi_day_trips` | `weekly_trip_id`، `city_order`، `city_name` |

المفتاح الأساسي هو (معرّف الرحلة، `city_order`)، وتُحذف مدن الرحلة مع حذف الرحلة. الـ API يرسلها في `route_cities` (قائمة أسماء).

شغّلي `delniDatabase/upgrade_2026-12-19.sql` مرة واحدة على `DelniDB`، أو من داخل `delni-backend`:

```
php artisan migrate --path=database/migrations/2026_12_19_000000_create_trip_cities_tables.php
```

## 10. حذف «العنوان» و«ملاحظة على المواعيد» و«خصم رواد دلّني» من المولات (20 ديسمبر)

حُذفت الأعمدة `address` و`hours_note` و`discount_percentage` من جدول `malls`، ومعها الحقول في نموذج إضافة المول وتعديله: المدينة ورابط الخريطة تكفي لتحديد مكان المول، وساعات العمل ويوم الإغلاق تكفي لمواعيده، والمولات لم يعد لها خصم (فلا تظهر في إعلانات العروض). لعمود الخصم قيد قيمة افتراضية يُحذف قبله، وملف الترقية يفعل ذلك.

شغّلي `delniDatabase/upgrade_2026-12-20.sql` مرة واحدة على `DelniDB`، أو هذا الأمر وحده من داخل `delni-backend`:

```
php artisan migrate --path=database/migrations/2026_12_20_000000_drop_address_hours_note_discount_from_malls.php
```

---

## 11. عقد للشواطئ والحرف اليدوية، و«رقم التعاقد» (23 ديسمبر)

**الملف:** `2026_12_31_000000_add_contract_dates_to_beaches_and_handicrafts.php` (ومثله `delniDatabase/upgrade_2026-12-31.sql`)

| الجدول | الحقل الجديد | النوع | ملاحظة |
|---|---|---|---|
| `beaches` | `contract_start_date` | تاريخ | اختياري، وإن لم يُرسل يكون تاريخ يوم الإضافة |
| `beaches` | `contract_end_date` | تاريخ | مطلوب عند إضافة شاطئ أو بحيرة جديدة |
| `handicrafts` | `contract_start_date` | تاريخ | مثل الشواطئ |
| `handicrafts` | `contract_end_date` | تاريخ | مثل الشواطئ |

- قيد `CK_beaches_contract_dates` و`CK_handicrafts_contract_dates`: نهاية العقد لا تكون قبل بدايته.
- المفتاح الأساسي `beach_id` و`craft_id` صار يكتبه الأدمن بنفسه باسم «رقم التعاقد» كما في العقد الورقي (أحرف إنجليزية وأرقام و`-` و`_` و`/`). السجلات القديمة تبقى بمفاتيحها.
- تنبيه انتهاء العقد يشمل الآن الشواطئ والحرف مع الفنادق والمطاعم والمولات: تذكير للأدمن قبل 30 يوماً، وفي يوم الانتهاء يصير السجل «موقوف» ويختفي عن السياح حتى يُجدَّد العقد.
- في نماذج الفنادق والمطاعم والمولات صار اسم المفتاح «رقم التعاقد» بدل «رقم القيد»، دون أي تغيير في الجداول.

## 12. الدعم الفني لأصحاب الحسابات فقط (23 ديسمبر)

**الملفات:** `2027_01_01_000000_remove_visitor_from_support_conversations.php` و`delniDatabase/upgrade_2027-01-01.sql`

- قيد `CK_support_conversations_owner` لم يعد يقبل `owner_role = 'visitor'`؛ فكل محادثة دعم لها صاحب حساب واحد (سائح أو مرشد أو سائق أو شركة نقل أو معلن).
- الزائر لا يرى زر الدعم ولا يستطيع المراسلة، وخدمة `/api/support/messages` ترد عليه بـ 401 «يرجى تسجيل الدخول أولاً».
- يرفض الملف التغيير دون أن يمس أي شيء إذا وُجدت محادثة زائر محفوظة (لا توجد في قاعدتنا).
- شغّليه بعد ملف 31 ديسمبر: `php artisan migrate --path=database/migrations/2027_01_01_000000_remove_visitor_from_support_conversations.php`

## 13. فروع المطاعم: الاسم والمدينة والهاتف ورابط الخريطة فقط (24 ديسمبر)

- حُذف العمودان `restaurant_branches.address` و`restaurant_branches.working_hours`. كانا فارغين في كل الفروع الأربعين، وأُزيلا من نموذج الأدمن والمنصة والتطبيق.
- يبقى في الجدول: `branch_id` (المفتاح)، `facility_id` (مفتاح أجنبي إلى `restaurants_cafes` مع الحذف المتتالي)، `branch_name`، `city`، `phone_number`، `google_maps_url`، `branch_order`.
- كل عمود يحمل قيمة واحدة، وكل عمود يعتمد على المفتاح `branch_id` وحده. القيد `uq_restaurant_branches_name (facility_id, branch_name)` يمنع تكرار اسم الفرع للمطعم نفسه.
- ملف الهجرة: `2027_01_02_000000_drop_address_and_hours_from_restaurant_branches.php`، ونسخته لمسرة: `delniDatabase/upgrade_2027-01-02.sql`، تُشغَّل بعد ملف 2027-01-01.

## 14. إصلاح الثغرات التي ظهرت في تحليل القاعدة (25 ديسمبر)

**الملفات:** `2027_01_03_000000_drop_unused_columns_from_users.php` و`delniDatabase/upgrade_2027-01-03.sql` (يُشغَّل بعد ملف 2027-01-02)

- **حُذف عمودان من `users`:** `email_verified_at` و`remember_token`. كلاهما من قالب Laravel الجاهز ولم يستخدمهما النظام قط، وكانا فارغين في كل السجلات. دخول الأدمن يعتمد على رموز API، لا على جلسة «تذكرني».
- **`daily_trip_cancelled_dates` صار له زر:** «إلغاء يوم» في بطاقة كل رحلة يومية في لوحة الأدمن. يختار الأدمن موعداً من أيام انطلاق الرحلة ويكتب السبب، فيُسجَّل اليوم في الجدول وتُلغى حجوزاته ويصل الإشعار لأصحابها. يرفض الخادم يوماً لا تنطلق فيه الرحلة أو يوماً أُلغي من قبل. صارت قائمة الرحلات اليومية تعيد `cancelled_dates` لكل رحلة.
- **`private_trip_stations.station_time` و`station_desc`:** كان النموذج يرسلهما، لكن الخادم يحفظ فقط الحقول التي لها قاعدة تحقق، فكانا يُحذفان قبل الحفظ. أُضيفت قواعدهما، ووقت المحطة صار إلزامياً في الخادم ونموذج الأدمن.
- **`private_trips.departure_city`:** صار إلزامياً عند إرسال طلب الرحلة الخاصة (طرابلس أو بنغازي). أُضيف اختياره في التطبيق كما في المنصة.
- **`private_trips.customer_requirements`:** صار يحمل ملاحظات السائح فقط. المنصة كانت تكتب فيه أيضاً مدينة الانطلاق والمعالم والمرشد، مع أن لها عموداً وجداول خاصة، فكانت تُخزَّن مرتين.
- **الشواطئ والحرف بدون تاريخ عقد:** تظهر في لوحة الأدمن بتنبيه وزر «أدخل تاريخ العقد». التواريخ تؤخذ من العقود الورقية، فلا تُملأ تلقائياً.

## 15. الحرف اليدوية بلا عقد: ستة أنواع ومدينة ودورات تعليمية (26 ديسمبر)

**الملفات:** `2027_01_04_000000_simplify_handicrafts.php` و`delniDatabase/upgrade_2027-01-04.sql` (يُشغَّل بعد ملف 2027-01-03)

لا يوجد عقد بين دلّني والحرف اليدوية، فصار جدول `handicrafts` يحمل ما يحتاجه السائح فقط:

| العمود | النوع | الوصف |
|---|---|---|
| `craft_id` | نص (المفتاح) | يولّده الخادم `CRF-...`، والسجلات القديمة تبقى بمفاتيحها |
| `craft_name` | نص | اسم الصناعة |
| `craft_type` | نص | واحد من ستة: فخار وخزف، نسيج وسجاد، الفضة والحلي، الجلود والأحذية، السعف والخوص، النحاس والنقش (قيد `CK_handicrafts_type`) |
| `city` | نص | مدينة الصناعة |
| `google_maps_url` | نص | موقعها على خرائط Google |
| `description` | نص | وصف الصناعة |
| `has_courses` | بت | هل تُقدَّم دورات تعليمية (افتراضياً لا) |
| `status` | نص | نشط أو موقوف |
| `created_at` | تاريخ ووقت | وقت الإضافة |

- الصور تبقى في `handicraft_photos` (حتى خمس صور، الأولى صورة الغلاف).
- **حُذف:** `place_id` ومفتاحه الأجنبي إلى `places_tourist`، و`market_name`، و`contract_start_date` و`contract_end_date` وقيدهما، وجدول `handicraft_materials` كاملاً.
- قبل الحذف أخذت كل حرفة مدينة المعلم الذي كانت مرتبطة به، وأُضيف اسم السوق إلى آخر الوصف («تجدها في ...»)، وحُدد النوع من اسم الحرفة ثم من موادها. فلم تضع أي معلومة.
- لم تعد الحرف ضمن تنبيهات انتهاء العقود، ولا تُوقَف تلقائياً. الأدمن وحده يخفي حرفة باختيار «موقوف».
- كل عمود يحمل قيمة واحدة ويعتمد على المفتاح `craft_id` وحده.
