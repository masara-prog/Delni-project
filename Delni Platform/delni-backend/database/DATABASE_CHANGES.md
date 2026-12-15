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
| `city`، `address` | نص | المدينة والعنوان |
| `phone_number` | نص (20) | اختياري |
| `description` | نص طويل | نبذة |
| `opening_time`، `closing_time` | نص (5) | بصيغة `10:00` |
| `closed_day` | نص (20) | يوم الإغلاق الأسبوعي، وفارغ يعني مفتوح كل الأيام |
| `hours_note` | نص (200) | ملاحظة على المواعيد |
| `stores_count`، `floors_count` | رقم | عدد المحلات والطوابق |
| `google_maps_url` | نص (500) | رابط الخريطة، ومنه تُحسب المسافة عن السائح |
| `discount_percentage` | رقم | خصم رواد دلّني |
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
| `city`، `venue_name`، `address`، `google_maps_url` | المكان |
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
| `weekly_trip_photos` | `weekly_trips` | `photo_1`…`photo_5` |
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
