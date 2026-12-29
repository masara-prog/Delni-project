<?php

namespace App\Models;

use App\Support\ListInput;
use App\Models\Concerns\HasPhotoSlots;
use Illuminate\Database\Eloquent\Model;

class Mall extends Model
{
    use HasPhotoSlots;

    // Pictures are rows of the photos table (App\Support\PhotoSlots), still read and set as the old attributes
    public static function photoKind(): string
    {
        return 'mall';
    }

    protected $table = 'malls';
    protected $primaryKey = 'mall_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    // Only for the partner's contract reminders: never in public lists (the admin gets it in FacilityController)
    protected $hidden = ['email'];

    protected $fillable = [
        'email',
        'mall_id', 'mall_name', 'city', 'phone_number', 'description',
        'opening_time', 'closing_time', 'stores_count', 'floors_count',
        'google_maps_url', 'partnership_status', 'contract_start_date', 'contract_end_date',
        'mall_image_1', 'mall_image_2', 'mall_image_3', 'mall_image_4', 'mall_image_5', 'created_at',
    ];

    protected $casts = [
        'stores_count' => 'integer',
        'floors_count' => 'integer',
        'contract_start_date' => 'date:Y-m-d',
        'contract_end_date' => 'date:Y-m-d',
    ];

    public function services()
    {
        return $this->hasMany(MallService::class, 'mall_id', 'mall_id');
    }

    // Replaces the mall's rows in mall_services (duplicates dropped)
    public function replaceServices($value): void
    {
        $this->services()->delete();
        $names = array_unique(array_map(fn ($s) => mb_substr($s, 0, 100), ListInput::parse($value)));
        foreach ($names as $service) {
            $this->services()->create(['service' => $service]);
        }
    }
}
