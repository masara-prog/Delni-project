<?php

namespace App\Support;

use Illuminate\Database\Query\Expression;
use Illuminate\Support\Facades\DB;

/**
 * Pictures of trips, hotels, restaurants, malls and events live in one row per picture
 * (<kind>_photos: owner id, photo_order 1..n, photo_url) instead of repeated columns photo_1..photo_5.
 *
 * The API still answers with the old keys (photo_1, hotel_photo_1, facility_image_1, mall_image_1, cover_image…),
 * so the platform and the app read the pictures exactly as before.
 */
class PhotoSlots
{
    // kind => [photos table, owner column, response key of picture n (null = event keys), number of slots]
    public const KINDS = [
        'daily' => ['daily_trip_photos', 'daily_trip_id', 'photo_', 5],
        'weekly' => ['multi_day_trip_photos', 'weekly_trip_id', 'photo_', 5],
        'hotel' => ['hotel_photos', 'hotel_id', 'hotel_photo_', 5],
        'restaurant' => ['restaurant_photos', 'facility_id', 'facility_image_', 5],
        'mall' => ['mall_photos', 'mall_id', 'mall_image_', 5],
        'event' => ['event_photos', 'event_id', null, 4],
        'beach' => ['beach_photos', 'beach_id', 'beach_image_', 5],
        'craft' => ['handicraft_photos', 'craft_id', 'craft_image_', 5],
    ];

    public static function slots(string $kind): int
    {
        return self::KINDS[$kind][3];
    }

    /** The response key of picture $n (events: cover_image, image_2, image_3, image_4). */
    public static function key(string $kind, int $n): string
    {
        $prefix = self::KINDS[$kind][2];
        return $prefix === null ? ($n === 1 ? 'cover_image' : "image_{$n}") : "{$prefix}{$n}";
    }

    /** Which picture a response key names (or null when it is not a picture key of this kind). */
    public static function order(string $kind, string $key): ?int
    {
        for ($n = 1; $n <= self::slots($kind); $n++) {
            if (self::key($kind, $n) === $key) {
                return $n;
            }
        }
        return null;
    }

    /** One picture as a sub-select, for query-builder lists: (SELECT photo_url … photo_order = n) AS alias. */
    public static function column(string $kind, string $ownerExpr, int $n = 1, ?string $alias = null): Expression
    {
        [$table, $owner] = self::KINDS[$kind];
        $alias ??= self::key($kind, $n);
        return DB::raw("(SELECT ph{$n}.photo_url FROM {$table} ph{$n} WHERE ph{$n}.{$owner} = {$ownerExpr} AND ph{$n}.photo_order = {$n}) AS {$alias}");
    }

    /** Every picture of the kind as sub-selects under its response key. */
    public static function columns(string $kind, string $ownerExpr): array
    {
        return array_map(fn ($n) => self::column($kind, $ownerExpr, $n), range(1, self::slots($kind)));
    }

    /** Pictures of many owners at once: [owner id => [order => url]]. */
    public static function load(string $kind, iterable $ids): array
    {
        [$table, $owner] = self::KINDS[$kind];
        $ids = array_values(array_unique(array_filter(array_map('strval', is_array($ids) ? $ids : iterator_to_array($ids)), 'strlen')));
        $out = [];
        foreach (array_chunk($ids, 1000) as $chunk) {
            foreach (DB::table($table)->whereIn($owner, $chunk)->orderBy('photo_order')->get([$owner, 'photo_order', 'photo_url']) as $row) {
                $out[(string) $row->{$owner}][(int) $row->photo_order] = $row->photo_url;
            }
        }
        return $out;
    }

    /**
     * Writes pictures by order: a value saves that picture, an empty value removes it.
     * Orders that are not given are left as they are.
     */
    public static function replace(string $kind, string $id, array $byOrder): void
    {
        [$table, $owner] = self::KINDS[$kind];
        // The files used before, so a picture that only moved to another order (made the main one, or a gap closed)
        // keeps its file: a file is removed only when no order uses it any more, after all the orders are written
        $before = DB::table($table)->where($owner, $id)->pluck('photo_url')->map(fn ($u) => (string) $u)->all();
        foreach ($byOrder as $n => $url) {
            $n = (int) $n;
            if ($n < 1 || $n > self::slots($kind)) {
                continue;
            }
            $where = [$owner => $id, 'photo_order' => $n];
            if ($url === null || trim((string) $url) === '') {
                DB::table($table)->where($where)->delete();
            } elseif (DB::table($table)->where($where)->exists()) {
                DB::table($table)->where($where)->update(['photo_url' => $url]);
            } else {
                DB::table($table)->insert($where + ['photo_url' => $url]);
            }
        }
        $after = DB::table($table)->where($owner, $id)->pluck('photo_url')->map(fn ($u) => (string) $u)->all();
        foreach (array_unique(array_diff($before, $after)) as $gone) {
            if ($gone !== '') {
                self::deleteUpload($gone);
            }
        }
    }

    /** Removes a replaced or deleted picture's file, so the uploads folder does not keep pictures nothing uses. */
    private static function deleteUpload(string $url): void
    {
        if (!str_starts_with($url, '/uploads/') || str_contains($url, '..')) {
            return;
        }
        // Pictures are written by Base64Image under the site's public folder (next to delni-backend)
        $path = base_path('../public/' . ltrim($url, '/'));
        if (is_file($path)) {
            @unlink($path);
        }
    }

    /** Takes the picture keys out of a row of values: [values without pictures, [order => url]]. */
    public static function split(string $kind, array $values): array
    {
        $photos = [];
        foreach ($values as $key => $value) {
            if (($n = self::order($kind, (string) $key)) !== null) {
                $photos[$n] = $value;
                unset($values[$key]);
            }
        }
        return [$values, $photos];
    }
}
