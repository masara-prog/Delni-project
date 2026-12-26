<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Laravel\Sanctum\HasApiTokens;

/**
 * An organiser of promotions and events (event_organizers). One that registered from the sign-in page also has an
 * account (email + password): the "advertiser" role, which can only send promotional ads for the admin to review.
 * account_status: نشط / مقيّد / موقوف (NULL = an organiser that only sent the open request form).
 */
class EventOrganizer extends Model
{
    use HasApiTokens;

    public const ACTIVE = 'نشط';
    public const SUSPENDED = 'موقوف';
    // Restricted: may still sign in and read, but sends no new ads, and none of its ads is shown to tourists
    public const RESTRICTED = 'مقيّد';

    /** Statuses whose ads are hidden from the site and the app. */
    public const HIDDEN = [self::SUSPENDED, self::RESTRICTED];

    protected $table = 'event_organizers';
    protected $primaryKey = 'organizer_id';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'organizer_name', 'organizer_type', 'contact_person', 'contact_phone', 'contact_email', 'license_number',
        'email', 'password', 'account_status', 'created_at',
    ];

    protected $hidden = ['password'];
}
