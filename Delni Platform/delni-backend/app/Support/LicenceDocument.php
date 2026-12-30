<?php

namespace App\Support;

/**
 * The guide's licence document sent as a data URL: an image or a PDF, judged by its bytes (the declared type is ignored,
 * so a web page named "image" is refused).
 */
class LicenceDocument
{
    private const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    private const MAX_BYTES = 10 * 1024 * 1024;

    /** Arabic reason the document is refused, or null when it is accepted. */
    public static function problem(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return 'أرفق وثيقة الترخيص (صورة أو ملف PDF)؛ لا يمكن مراجعة الطلب بدونها';
        }
        $comma = strpos($value, ',');
        $head = $comma === false ? '' : substr($value, 0, $comma);
        $bytes = str_starts_with($head, 'data:') && str_ends_with($head, ';base64') ? base64_decode(substr($value, $comma + 1), true) : false;
        if ($bytes === false || $bytes === '') {
            return 'تعذرت قراءة وثيقة الترخيص؛ أرفقها من جديد كصورة أو ملف PDF';
        }
        if (strlen($bytes) > self::MAX_BYTES) {
            return 'حجم وثيقة الترخيص كبير؛ الحد الأقصى 10 ميغابايت';
        }
        $type = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        return in_array($type, self::TYPES, true) ? null : 'وثيقة الترخيص يجب أن تكون صورة (JPG أو PNG أو WEBP) أو ملف PDF';
    }
}
