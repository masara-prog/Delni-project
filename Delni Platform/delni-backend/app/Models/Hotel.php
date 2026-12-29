<?php

namespace App\Models;

use App\Support\ListInput;
use App\Models\Concerns\HasPhotoSlots;
use Illuminate\Database\Eloquent\Model;

class Hotel extends Model
{
    use HasPhotoSlots;

    // Pictures are rows of the photos table (App\Support\PhotoSlots), still read and set as the old attributes
    public static function photoKind(): string
    {
        return 'hotel';
    }

    protected $table = 'hotels';
    protected $primaryKey = 'hotel_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    // Only for the partner's contract reminders: never in public lists (the admin gets it in FacilityController)
    protected $hidden = ['email'];

    protected $fillable = [
        'email',
        'hotel_id',
        'hotel_name',
        'city',
        'phone_number',
        'star_rating',
        'partnership_status',
        'hotel_photo_1',
        'hotel_photo_2',
        'hotel_photo_3',
        'hotel_photo_4',
        'hotel_photo_5',
        'property_type',
        'google_maps_url',
        'description',
        'working_hours',
        'discount_percentage',
        'contract_start_date',
        'contract_end_date',
    ];

    protected $casts = [
        'star_rating' => 'integer',
        'discount_percentage' => 'integer',
        'contract_start_date' => 'date:Y-m-d',
        'contract_end_date' => 'date:Y-m-d',
    ];

    public function weeklyTrips()
    {
        return $this->belongsToMany(WeeklyTrip::class, 'hotels_trip_multi_day', 'hotel_id', 'weekly_trip_id');
    }

    public function amenities()
    {
        return $this->hasMany(HotelAmenity::class, 'hotel_id', 'hotel_id');
    }

    public function privateTrips()
    {
        return $this->belongsToMany(PrivateTrip::class, 'hotels_trip_private', 'hotel_id', 'private_trip_id');
    }

    // Replaces the hotel's rows in hotel_amenities
    public function replaceAmenities($value): void
    {
        $this->amenities()->delete();
        foreach (ListInput::parse($value) as $amenity) {
            $this->amenities()->create(['amenity' => $amenity]);
        }
    }
}
