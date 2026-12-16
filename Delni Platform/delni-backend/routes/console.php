<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Contracts and licenses: one alert a month before they end and one on the day they end (was an hourly timer in the Node bridge)
Artisan::command('contracts:check-expiring', function () {
    $created = \App\Support\ContractExpiryAlerts::run();
    $this->info("Contract expiry alerts created: {$created}");
})->purpose('Alert about contracts and licenses: a month before they end, and on the day they end');

\Illuminate\Support\Facades\Schedule::command('contracts:check-expiring')->hourly();

// Guides past the age limit (55): warned a month before, then restricted, and the admin is told (App\Support\AgeRules)
Artisan::command('guides:age-check', function () {
    [$warned, $restricted] = \App\Support\AgeRules::checkGuides();
    $this->info("Guides warned: {$warned}, restricted: {$restricted}");
})->purpose('Warn, then restrict, guides who pass the age limit');

\Illuminate\Support\Facades\Schedule::command('guides:age-check')->dailyAt('06:00');

// Trips sent to a guide and left unanswered for 24 hours go back to the admin, who chooses another guide
Artisan::command('guides:reply-timeout', function () {
    $count = \App\Support\GuideReplyTimeout::run();
    $this->info("Trips taken back from guides: {$count}");
})->purpose('Take back trips a guide has not answered within 24 hours');

\Illuminate\Support\Facades\Schedule::command('guides:reply-timeout')->everyFiveMinutes();

// Data retention policy (config/retention.php): inactive tourist accounts warned, deactivated, then anonymised;
// rejected guides' licence files and ended companies' insurance images deleted; expired tokens and codes, old
// notifications and idle support chats deleted. --dry-run only counts. Bookings and other financial records are never deleted.
Artisan::command('data:cleanup {--dry-run : Count what would be done without changing anything}', function () {
    $report = (new \App\Support\DataRetention())->run((bool) $this->option('dry-run'));
    foreach ($report as $step => $count) {
        $this->line(str_pad($step, 42) . $count);
    }
    $this->info($this->option('dry-run') ? 'Dry run: nothing was changed.' : 'Data retention cleanup done.');
})->purpose('Apply the data retention policy (accounts, personal files, technical data)');

\Illuminate\Support\Facades\Schedule::command('data:cleanup')->dailyAt('03:00');

// One-off: images saved inside the database as base64 text (older records) become files under public/uploads,
// so lists such as /api/guides and /api/places no longer carry megabytes of image text. New uploads are files already.
Artisan::command('images:extract', function () {
    // table => [id column, image column, file name prefix, uploads folder]
    $sources = [
        ['tour_guides', 'license_number', 'avatar', 'guide', 'guides'],
        ['places_tourist', 'place_id', 'place_image', 'place', 'places'],
        ['vehicles', 'plate_number', 'vehicle_image', 'vehicle', 'vehicles'],
        ['vehicles', 'plate_number', 'insurance_image', 'insurance', 'vehicles'],
    ];
    foreach ($sources as [$table, $key, $column, $prefix, $folder]) {
        $moved = $skipped = 0;
        foreach (\Illuminate\Support\Facades\DB::table($table)->where($column, 'like', 'data:%')->get([$key, $column]) as $row) {
            try {
                $path = \App\Support\Base64Image::store($row->{$column}, "{$prefix}-{$row->{$key}}", $folder);
                \Illuminate\Support\Facades\DB::table($table)->where($key, $row->{$key})->update([$column => $path]);
                $moved++;
            } catch (\Illuminate\Validation\ValidationException) {
                $skipped++; // not a supported raster image: left as it is
            }
        }
        $this->info("{$table}.{$column}: {$moved} moved to files, {$skipped} left (unsupported format)");
    }
})->purpose('Move base64 images stored in the database into files under public/uploads');
