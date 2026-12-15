<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Live bus tracking: the latest position of each vehicle while its driver reports the trip on the road.
 * One row per vehicle (no history is kept); the row is removed when the trip is completed.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv' || DB::selectOne("SELECT OBJECT_ID('vehicle_live_positions') AS id")->id) {
            return;
        }
        DB::statement("CREATE TABLE vehicle_live_positions (
            plate_number varchar(30) NOT NULL CONSTRAINT PK_vehicle_live_positions PRIMARY KEY,
            driver_license_number varchar(50) NOT NULL,
            latitude decimal(9,6) NOT NULL,
            longitude decimal(9,6) NOT NULL,
            speed_kmh decimal(5,1) NULL,
            heading smallint NULL,
            accuracy_m int NULL,
            recorded_at datetime NOT NULL,
            CONSTRAINT FK_vehicle_live_positions_vehicles FOREIGN KEY (plate_number) REFERENCES vehicles(plate_number),
            CONSTRAINT FK_vehicle_live_positions_drivers FOREIGN KEY (driver_license_number) REFERENCES drivers(driver_license_number),
            CONSTRAINT CK_vehicle_live_positions_lat CHECK (latitude BETWEEN -90 AND 90),
            CONSTRAINT CK_vehicle_live_positions_lng CHECK (longitude BETWEEN -180 AND 180),
            CONSTRAINT CK_vehicle_live_positions_heading CHECK (heading IS NULL OR heading BETWEEN 0 AND 359)
        )");
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS vehicle_live_positions');
    }
};
