<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlaceTourist extends Model
{
    protected $table = 'places_tourist';
    protected $primaryKey = 'place_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'place_id',
        'description',
        'city',
        'longitude',
        'latitude',
        'category',
        'place_image',
        'region',
    ];
    // Highlights are rows of places_tourist_highlights (highlightItems)

    // A landmark is named by its tourist city (the place_name column was removed); sent as place_name for the pages
    protected $appends = ['place_name', 'google_maps_url'];

    public function getPlaceNameAttribute(): ?string
    {
        return $this->city;
    }

    // The map link is built from the coordinates (no stored column, so it can never disagree with them)
    public function getGoogleMapsUrlAttribute(): ?string
    {
        if ($this->latitude === null || $this->longitude === null) {
            return null;
        }
        return 'https://maps.google.com/?q=' . (float) $this->latitude . ',' . (float) $this->longitude;
    }

    protected $casts = [
        'longitude' => 'decimal:6',
        'latitude' => 'decimal:6',
    ];

    public function weeklyTrips()
    {
        return $this->belongsToMany(WeeklyTrip::class, 'places_trip_multi_day', 'place_id', 'weekly_trip_id');
    }

    public function dailyTrips()
    {
        return $this->belongsToMany(DailyTrip::class, 'places_trip_daily', 'place_id', 'daily_trip_id');
    }

    public function privateTrips()
    {
        return $this->belongsToMany(PrivateTrip::class, 'places_trip_private', 'place_id', 'private_trip_id')->withPivot('visit_order');
    }

    public function highlightItems()
    {
        return $this->hasMany(PlaceTouristHighlight::class, 'place_id', 'place_id')->orderBy('display_order');
    }

    public function guides()
    {
        return $this->belongsToMany(TourGuide::class, 'guide_places', 'place_id', 'license_number');
    }
}
