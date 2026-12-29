<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Request;

/**
 * What an admin with chosen sections (admin_permissions) may reach through the API. The dashboard only locks the
 * section's button; this is the check that counts. The main admin, and an admin with no rows (every section), pass.
 */
class AdminSections
{
    // [methods, path after /api/ (regular expression), sections: any one of them is enough]
    private const RULES = [
        ['*', 'support/sessions.*', ['inquiries_chat']],
        ['GET', 'tourists/[^/]+|bookings/tourist/[^/]+', ['tourists', 'bookings']],
        ['*', 'tourists.*|admin/accounts/tourist/.*', ['tourists']],
        ['*', 'admin/accounts/guide/.*|guides/.*|dashboard/guide/.*', ['guides']],
        ['*', 'admin/accounts/driver/.*|dashboard/driver/.*', ['drivers']],
        ['*', 'admin/accounts/advertiser/.*|admin/advertisers.*', ['advertisers']],
        ['*', 'bookings/ticket/.*|bookings/[^/]+/[^/]+/check-in', ['scanner', 'bookings']],
        ['*', 'bookings/.*', ['bookings']],
        ['*', 'private-trips.*', ['private_trips']],
        ['*', 'offers/.*', ['offers']],
        ['POST', 'trips/.*', ['trips']],
        ['*', 'trip-highlights/.*', ['trips']],
        ['*', 'places', ['landmarks']],
        ['*', 'hotels', ['hotels']],
        ['*', 'restaurants.*|restaurant-branches/.*', ['restaurants']],
        ['*', 'malls', ['malls']],
        ['*', 'beaches', ['beaches']],
        ['*', 'handicrafts', ['crafts']],
        ['*', 'souvenirs', ['souvenirs']],
        ['*', 'experiences/.*', ['experiences']],
        ['*', 'events.*', ['events']],
        ['*', 'admin/stats', ['analytics']],
        ['*', 'transport/companies.*', ['companies']],
        ['*', 'dashboard/transport/.*', ['companies', 'vehicles', 'drivers']],
        ['*', 'transport/vehicles', ['vehicles', 'companies']],
        ['*', 'transport/drivers', ['drivers', 'companies']],
        ['*', 'uploads/documents/.*', ['guides', 'companies', 'vehicles', 'drivers']],
        // Filtered inside: each list only for the sections that need it
        ['GET', 'dashboard/admin', []],
        ['*', 'auth/.*|uploads|admin/admins.*', []],
    ];

    /** Whether this admin may open at least one of the sections. */
    public static function allows(User $admin, string ...$sections): bool
    {
        $own = self::own($admin);
        return $own === null || array_intersect($sections, $own) !== [];
    }

    /** The admin's own sections, or null when every section is open. */
    public static function own(User $admin): ?array
    {
        if ($admin->is_super_admin || strtolower((string) $admin->email) === 'masara2002@gmail.com') {
            return null;
        }
        return $admin->permissions;
    }

    /** $adminOnly: the route is for admins alone, so a path no rule names is closed to an admin with chosen sections. */
    public static function mayCall(User $admin, Request $request, bool $adminOnly): bool
    {
        if (self::own($admin) === null) {
            return true;
        }
        $path = preg_replace('#^api/#', '', $request->path());
        foreach (self::RULES as [$method, $pattern, $sections]) {
            if (($method === '*' || $method === $request->method()) && preg_match("#^(?:{$pattern})$#u", $path)) {
                return $sections === [] || self::allows($admin, ...$sections);
            }
        }
        return !$adminOnly;
    }
}
