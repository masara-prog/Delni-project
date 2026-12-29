<?php

namespace App\Models;

use App\Support\ListInput;
use App\Models\Concerns\HasPhotoSlots;
use Illuminate\Database\Eloquent\Model;

class RestaurantCafe extends Model
{
    use HasPhotoSlots;

    // Pictures are rows of the photos table (App\Support\PhotoSlots), still read and set as the old attributes
    public static function photoKind(): string
    {
        return 'restaurant';
    }

    protected $table = 'restaurants_cafes';
    protected $primaryKey = 'facility_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    // Only for the partner's contract reminders: never in public lists (the admin gets it in FacilityController)
    protected $hidden = ['email'];

    protected $fillable = [
        'email',
        'facility_id',
        'facility_name',
        'facility_type',
        'city',
        'phone_number',
        'description',
        'facility_image_1',
        'facility_image_2',
        'facility_image_3',
        'facility_image_4',
        'facility_image_5',
        'google_maps_url',
        'discount_percentage',
        'contract_start_date',
        'contract_end_date',
        'partnership_status',
    ];

    protected $casts = [
        'discount_percentage' => 'integer',
        'contract_start_date' => 'date:Y-m-d',
        'contract_end_date' => 'date:Y-m-d',
    ];

    public function features()
    {
        return $this->hasMany(RestaurantFeature::class, 'facility_id', 'facility_id');
    }

    public function dailyTrips()
    {
        return $this->hasMany(DailyTrip::class, 'restaurant_id', 'facility_id');
    }

    public function weeklyTrips()
    {
        return $this->belongsToMany(WeeklyTrip::class, 'restaurants_trip_multi_day', 'facility_id', 'weekly_trip_id');
    }

    // Replaces the facility's rows in restaurant_features
    public function replaceFeatures($value): void
    {
        $this->features()->delete();
        foreach (ListInput::parse($value) as $feature) {
            $this->features()->create(['feature' => $feature]);
        }
    }
}
