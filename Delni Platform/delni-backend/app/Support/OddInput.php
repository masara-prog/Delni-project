<?php

namespace App\Support;

use Illuminate\Http\Request;

/** Recognises values no form of the site or the app sends, so they are answered as bad input and not as a server fault. */
class OddInput
{
    // Fields that are lists by design; any other list or object in a request is odd
    private const LISTS = ['texts', 'photos', 'items', 'ticket_types', 'place_ids', 'places', 'working_days', 'recurring_days', 'permissions',
        'hotel_ids', 'restaurant_ids', 'vehicle_plates', 'route_cities', 'images', 'gallery', 'driverInfo', 'amenities', 'features',
        'services', 'messages', 'history', 'destinations', 'activities', 'itinerary_steps', 'stations'];

    public static function brokenText(mixed $value): bool
    {
        if (is_array($value)) {
            foreach ($value as $v) {
                if (self::brokenText($v)) {
                    return true;
                }
            }
            return false;
        }
        return is_string($value) && (str_contains($value, "\0") || !mb_check_encoding($value, 'UTF-8'));
    }

    public static function in(Request $request): bool
    {
        foreach ($request->all() as $field => $value) {
            if ((is_array($value) && !in_array($field, self::LISTS, true)) || (is_numeric($value) && abs((float) $value) > 1e9 && !preg_match('/^\d{1,20}$/', (string) $value))
                || is_float($value)) {
                return true;
            }
        }
        return false;
    }
}
