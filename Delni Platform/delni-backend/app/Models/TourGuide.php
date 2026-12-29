<?php

namespace App\Models;

use App\Support\ListInput;
use App\Models\Concerns\HasGuideLanguages;
use Illuminate\Database\Eloquent\Model;
use Laravel\Sanctum\HasApiTokens;

class TourGuide extends Model
{
    use HasGuideLanguages;

    use HasApiTokens;

    protected $table = 'tour_guides';
    protected $primaryKey = 'license_number';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'license_number',
        'full_name',
        'phone_number',
        'years_of_experience',
        'bio',
        'speaks_english',
        'speaks_french',
        'speaks_italian',
        'verification_status',
        'password',
        'email',
        'gender',
        'price_per_day',
        'avatar',
        'digital_certificate_file',
        'license_expiry_date',
        'availability_status',
        'birth_date',
    ];

    /**
     * The licence document is stored in the row itself as a data URL (often several MB). Lists, trips and
     * dashboards never show it, so every query reads a short marker in its place instead: "[db_stored]" when a
     * document exists, null otherwise. The admin opens the real file through GuideController::certificate().
     */
    public const STORED_FILE = '[db_stored]';

    protected static function booted(): void
    {
        static::addGlobalScope('light', function ($builder) {
            if ($builder->getQuery()->columns !== null) {
                return; // an explicit select() keeps its own columns
            }
            $table = $builder->getModel()->getTable();
            $all = self::tableColumns();
            $columns = array_values(array_diff($all, ['digital_certificate_file', 'pending_certificate_file']));
            $builder->select(array_map(fn ($c) => "{$table}.{$c}", $columns))
                ->selectRaw("CASE WHEN {$table}.digital_certificate_file IS NULL THEN NULL ELSE '" . self::STORED_FILE . "' END AS digital_certificate_file");
            // A licence document waiting for the admin's approval is several MB too
            if (in_array('pending_certificate_file', $all, true)) {
                $builder->selectRaw("CASE WHEN {$table}.pending_certificate_file IS NULL THEN NULL ELSE '" . self::STORED_FILE . "' END AS pending_certificate_file");
            }
        });

        // The marker is never written back over the real document
        static::saving(function (self $guide) {
            foreach (['digital_certificate_file', 'pending_certificate_file'] as $file) {
                if (($guide->getAttributes()[$file] ?? null) === self::STORED_FILE) {
                    $guide->offsetUnset($file);
                }
            }
        });
    }

    private static ?array $columnCache = null;

    public static function tableColumns(): array
    {
        // Reading the column list costs a query on SQL Server, so it is kept for a day (a migration clears it)
        return self::$columnCache ??= \Illuminate\Support\Facades\Cache::remember('tour_guides_columns', 86400,
            fn () => \Illuminate\Support\Facades\Schema::getColumnListing('tour_guides'));
    }

    /** The stored licence document itself (data URL or file path). */
    public static function certificateFile(string $licenseNumber): ?string
    {
        return \Illuminate\Support\Facades\DB::table('tour_guides')->where('license_number', $licenseNumber)->value('digital_certificate_file');
    }

    /** Whether the database has the licence-renewal columns (delniDatabase/upgrade_2027-01-06.sql). */
    public static function hasPendingLicence(): bool
    {
        return in_array('pending_licence_at', self::tableColumns(), true);
    }

    public const AVAILABLE = 'متاح';
    public const ON_LEAVE = 'إجازة';
    public const AVAILABILITY = [self::AVAILABLE, self::ON_LEAVE];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'years_of_experience' => 'integer',
        'price_per_day' => 'decimal:2',
        'license_expiry_date' => 'date:Y-m-d',
        'pending_license_expiry_date' => 'date:Y-m-d',
    ];

    public const MAX_EXPERIENCE = 40;

    /**
     * Years of experience as shown everywhere: the years written at sign-up plus one for each full year since the
     * guide registered, once the account was accepted. The stored number itself never changes, so no job is needed.
     */
    public static function experienceNow($stored, $since, ?string $status): int
    {
        $stored = (int) $stored;
        if (!$since || in_array($status, [null, 'قيد المراجعة', 'مرفوض'], true)) {
            return $stored;
        }
        $from = \Carbon\Carbon::parse(substr((string) $since, 0, 10), 'Africa/Tripoli');
        $years = max(0, (int) floor($from->diffInYears(now('Africa/Tripoli')->startOfDay())));
        return max($stored, min(self::MAX_EXPERIENCE, $stored + $years));
    }

    public function getYearsOfExperienceAttribute($value): int
    {
        return self::experienceNow($value, $this->attributes['created_at'] ?? null, $this->attributes['verification_status'] ?? null);
    }

    /** A form sends back the number it was shown: the years already added are taken off, so they are not counted twice. */
    public function setYearsOfExperienceAttribute($value): void
    {
        $stored = $this->attributes['years_of_experience'] ?? null;
        $shown = $stored === null ? null : $this->getYearsOfExperienceAttribute($stored);
        if ($shown !== null && (int) $value === $shown) {
            return;
        }
        $this->attributes['years_of_experience'] = $shown === null ? (int) $value : max(2, (int) $value - ($shown - (int) $stored));
    }

    public function dailyTrips()
    {
        return $this->hasMany(DailyTrip::class, 'guide_license_number', 'license_number');
    }

    public function weeklyTrips()
    {
        return $this->hasMany(WeeklyTrip::class, 'guide_license_number', 'license_number');
    }

    public function privateTrips()
    {
        return $this->hasMany(PrivateTrip::class, 'guide_license_number', 'license_number');
    }

    public function workingDays()
    {
        return $this->hasMany(GuideWorkingDay::class, 'license_number', 'license_number');
    }

    public function places()
    {
        return $this->belongsToMany(PlaceTourist::class, 'guide_places', 'license_number', 'place_id');
    }

    // Replaces the guide's rows in guide_working_days
    public function replaceWorkingDays($value): void
    {
        $this->workingDays()->delete();
        foreach (ListInput::dayNames($value) as $day) {
            $this->workingDays()->create(['day_of_week' => $day]);
        }
    }

    // Replaces the guide's landmarks of expertise in guide_places (unknown place ids are ignored, as the bridge did)
    public function replacePlaces($value): void
    {
        $ids = array_map(fn ($p) => is_array($p) ? ($p['place_id'] ?? $p['id'] ?? '') : $p, (array) $value);
        $valid = PlaceTourist::whereIn('place_id', ListInput::parse($ids))->pluck('place_id')->all();
        $this->places()->sync($valid);
    }
}
