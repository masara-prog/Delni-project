<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\TrackingController;
use App\Http\Controllers\Api\TransportController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\FacilityController;
use App\Http\Controllers\Api\GuideController;
use App\Http\Controllers\Api\PlaceController;
use App\Http\Controllers\Api\TouristController;
use App\Http\Controllers\Api\TripCatalogController;
use App\Http\Controllers\Api\TripOfferController;
use App\Http\Controllers\Api\PrivateTripController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\SupportMessageController;

/*
|--------------------------------------------------------------------------
| API Routes for Delni Platform
|--------------------------------------------------------------------------
*/

// --- Health Check ---
Route::get('/health', function () {
    return response()->json([
        'status' => 'online',
        'service' => 'Delni Laravel API',
        'database' => config('database.default'),
        'timestamp' => now()->toIso8601String(),
    ]);
});

// --- AI Chat & Itinerary Planner ---
Route::prefix('ai')->middleware('throttle:30,1,ai')->group(function () {
    Route::post('/chat', [AiController::class, 'chat']);
    Route::post('/plan-trip', [AiController::class, 'planTrip']);
});

// --- English mode: Arabic content translated once and cached (TranslateController) ---
Route::post('/translate', [\App\Http\Controllers\Api\TranslateController::class, 'translate'])->middleware('throttle:120,1,translate');

// --- Auth Routes (sign-in attempts are rate limited) ---
// Each limit has its own name (third parameter): without it Laravel counts every limited route of an IP together,
// so three sign-in attempts would also block the forgotten-password request for that minute.
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1,login');
    // Forgotten password: a code by email, then the new password (few requests a minute, so nobody floods an inbox or guesses codes)
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1,forgot');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1,reset');
    Route::post('/register/tourist', [AuthController::class, 'registerTourist'])->middleware('throttle:10,1,register-tourist');
    Route::post('/register/guide', [AuthController::class, 'registerGuide'])->middleware('throttle:10,1,register-guide');
    // Advertiser (an organiser that only sends promotional ads)
    Route::post('/register/advertiser', [AuthController::class, 'registerAdvertiser'])->middleware('throttle:10,1,register-advertiser');
    Route::post('/guide/resubmit', [AuthController::class, 'resubmitGuide'])->middleware(['expiry.recheck', 'throttle:10,1,guide-resubmit']);
    Route::post('/tourist/update-profile', [AuthController::class, 'updateTouristProfile'])->middleware('role:tourist');
});

// --- The signed-in account (any role): who am I, and sign out (the token is expired on the server) ---
Route::middleware('role:tourist,guide,transport,driver,admin,advertiser')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
});
Route::middleware('role:tourist,guide,transport,driver,admin')->group(function () {
    // Files as multipart/form-data (fields "file" and "kind"); which kinds a role may upload is checked in UploadController
    Route::post('/uploads', [UploadController::class, 'store'])->middleware('throttle:30,1,uploads');
});
// Licence and certificate documents are private: the admin only
Route::get('/uploads/documents/{name}', [UploadController::class, 'document'])->middleware('role:admin');

/*
| Public reads (visitors). Lists return extra rows/fields only to the admin (?all=1, private documents).
| Every write needs a token, and every role except the admin can only act as its own account (see RequireRole).
| Trips, offers, landmarks, guides, tourists, facilities and bookings are never deleted (status fields instead).
*/
Route::get('/trips/daily', [TripCatalogController::class, 'dailyIndex']);
Route::get('/trips/weekly', [TripCatalogController::class, 'weeklyIndex']);
Route::get('/trips/daily/{tripId}/availability', [TripCatalogController::class, 'dailyAvailability']);
Route::get('/offers/{kind}', [TripOfferController::class, 'index'])->whereIn('kind', ['daily', 'weekly']);
Route::get('/places', [PlaceController::class, 'index']);
Route::get('/guides', [GuideController::class, 'index']);
Route::get('/guides/{licenseNumber}', [GuideController::class, 'show']);
Route::get('/hotels', [FacilityController::class, 'hotels']);
Route::get('/restaurants', [FacilityController::class, 'restaurants']);
Route::get('/malls', [FacilityController::class, 'malls']);
// Libya's beaches and Libyan handicrafts (added by the admin)
Route::get('/beaches', [\App\Http\Controllers\Api\ExploreController::class, 'beaches']);
Route::get('/handicrafts', [\App\Http\Controllers\Api\ExploreController::class, 'handicrafts']);
// Tourists' experiences (photos and comments) and the souvenirs of the landmarks a trip visits
Route::get('/experiences', [\App\Http\Controllers\Api\ExperienceController::class, 'index']);
Route::get('/souvenirs', [\App\Http\Controllers\Api\ExperienceController::class, 'souvenirs']);
// «لا تفوّتها» on a trip, and a restaurant's branches (public)
Route::get('/trips/{type}/{tripId}/highlights', [\App\Http\Controllers\Api\TripHighlightController::class, 'index'])->where('type', 'daily|weekly|multi_day');
Route::get('/restaurants/{facilityId}/branches', [\App\Http\Controllers\Api\RestaurantBranchController::class, 'index']);

// --- Promotions and events (open request form; tickets paid in cash at the entrance) ---
Route::get('/events', [EventController::class, 'index']);
Route::post('/events/requests', [EventController::class, 'submitRequest'])->middleware('throttle:5,60,event-requests');
Route::get('/events/{eventId}', [EventController::class, 'show']);
Route::get('/events/{eventId}/availability', [EventController::class, 'availability']);
// The venue's staff (private check-in key) or the admin confirm entry by the ticket code
Route::middleware('throttle:60,1,event-checkin')->group(function () {
    Route::get('/event-checkin/{key}', [EventController::class, 'checkinEvent']);
    Route::get('/event-tickets/{code}', [EventController::class, 'findTicket']);
    Route::post('/event-tickets/{code}/checkin', [EventController::class, 'checkIn']);
});
// The staff of the place check a tourist's Delni discount pass (QR)
Route::get('/discount-pass/{code}', [\App\Http\Controllers\Api\DiscountPassController::class, 'verify'])->middleware('throttle:60,1,discount-verify');
Route::get('/reviews', [ReviewController::class, 'index']);
Route::get('/transport/companies', [TransportController::class, 'companies']);
Route::get('/transport/vehicles', [TransportController::class, 'vehicles']);
Route::get('/transport/drivers', [TransportController::class, 'drivers']);

// --- Notifications: the recipient is always the signed-in account (visitors can only write to the admin) ---
Route::get('/notifications', [NotificationController::class, 'index']);
Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
Route::post('/notifications', [NotificationController::class, 'store'])->middleware('throttle:30,1,notifications');
Route::post('/notifications/read', [NotificationController::class, 'markRead']);

// --- Support chat (support_messages): only a signed-in account writes to the administration; the admin answers ---
Route::middleware('role:tourist,guide,transport,driver,advertiser')->group(function () {
    Route::get('/support/messages', [SupportMessageController::class, 'index']);
    Route::post('/support/messages', [SupportMessageController::class, 'store'])->middleware('throttle:20,1,support');
});
Route::middleware('role:admin')->group(function () {
    Route::get('/support/sessions', [SupportMessageController::class, 'sessions']);
    Route::post('/support/sessions/{sessionId}/reply', [SupportMessageController::class, 'reply']);
    Route::post('/support/sessions/{sessionId}/read', [SupportMessageController::class, 'markRead']);
});

// --- Tourist ---
Route::middleware('role:tourist,admin')->group(function () {
    Route::get('/tourists/{touristId}', [TouristController::class, 'show']);
    Route::get('/bookings/tourist/{touristId}', [BookingController::class, 'touristBookings']);
    Route::get('/private-trips', [PrivateTripController::class, 'index']);
});
Route::middleware('role:tourist')->group(function () {
    Route::post('/bookings/daily', [BookingController::class, 'bookDaily']);
    Route::post('/bookings/weekly', [BookingController::class, 'bookWeekly']);
    Route::post('/bookings/{kind}/{bookingId}/cancel', [BookingController::class, 'cancel'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/private-trips', [PrivateTripController::class, 'store']);
    Route::post('/private-trips/{tripId}/decision', [PrivateTripController::class, 'decide']);
    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'toggle']);
    // «حقيبتي»: what the tourist will take on each trip, checked before leaving
    Route::get('/my/bag', [\App\Http\Controllers\Api\BagController::class, 'index']);
    Route::post('/my/bag', [\App\Http\Controllers\Api\BagController::class, 'save']);
    // The tourist deletes their own account: personal data wiped, bookings kept anonymously (App\Support\DataRetention)
    Route::post('/auth/delete-account', [AuthController::class, 'deleteAccount']);
    Route::post('/events/{eventId}/tickets', [EventController::class, 'book']);
    Route::get('/my/event-tickets', [EventController::class, 'myTickets']);
    // QR pass that proves the tourist uses Delni, for a hotel / restaurant / event discount
    Route::post('/discount-pass', [\App\Http\Controllers\Api\DiscountPassController::class, 'issue'])->middleware('throttle:30,1,discount-pass');
    Route::post('/experiences', [\App\Http\Controllers\Api\ExperienceController::class, 'store'])->middleware('throttle:20,1,experiences');
    Route::post('/my/event-tickets/{orderId}/cancel', [EventController::class, 'cancel']);
});

// --- Advertiser: their own promotional ads (sent for review; the organiser data comes from the account) ---
Route::middleware('role:advertiser')->group(function () {
    Route::get('/my/events', [EventController::class, 'myEvents']);
    Route::post('/my/events', [EventController::class, 'advertiserCreate'])->middleware('throttle:10,60,advertiser-events');
});

// --- Guide ---
Route::middleware('role:guide,admin')->group(function () {
    Route::get('/dashboard/guide/{licenseNumber}', [DashboardController::class, 'guideDashboard']);
    Route::put('/dashboard/guide/{licenseNumber}', [DashboardController::class, 'updateGuideProfile'])->middleware('expiry.recheck');
});
Route::middleware('role:guide')->group(function () {
    Route::post('/trips/weekly/{tripId}/guide-response', [TripCatalogController::class, 'weeklyGuideResponse'])->middleware('one.assignment');
    Route::post('/trips/daily/{tripId}/guide-response', [TripCatalogController::class, 'dailyGuideResponse'])->middleware('one.assignment');
    Route::post('/private-trips/{tripId}/guide-response', [PrivateTripController::class, 'guideResponse'])->middleware('one.assignment');
});

// --- Live bus tracking: the trip's travellers (today), its guide, the vehicle's company and driver, the admin ---
Route::middleware('role:tourist,guide,transport,driver,admin')->get('/trips/{kind}/{tripId}/live', [TrackingController::class, 'show'])
    ->whereIn('kind', ['daily', 'weekly', 'private']);

// --- Driver ---
Route::middleware('role:driver,admin')->group(function () {
    Route::get('/dashboard/driver/{driverLicenseNumber}', [DashboardController::class, 'driverDashboard']);
});
Route::middleware('role:driver')->prefix('transport')->group(function () {
    // Passwords are changed only by the account owner, who must enter the current password
    Route::post('/drivers/{licenseNumber}/password', [TransportController::class, 'changeDriverPassword']);
    Route::post('/drivers/{licenseNumber}/trip-stage', [TransportController::class, 'updateTripStage']);
    // Live bus position while the trip is on the road (one every few seconds is enough)
    Route::post('/drivers/{licenseNumber}/location', [TrackingController::class, 'report'])->middleware('throttle:40,1,bus-location');
});

// --- Transport company (its own vehicles and drivers; a driver also edits their own record) ---
Route::middleware('role:transport,admin')->group(function () {
    Route::get('/dashboard/transport/{contractNumber}', [DashboardController::class, 'transportDashboard']);
    Route::post('/transport/vehicles', [TransportController::class, 'saveVehicle']);
});
Route::post('/transport/drivers', [TransportController::class, 'saveDriver'])->middleware(['expiry.recheck', 'role:transport,driver,admin']);
Route::post('/transport/companies/{contractNumber}/password', [TransportController::class, 'changeCompanyPassword'])->middleware('role:transport');

// --- Admin ---
Route::middleware('role:admin')->group(function () {
    Route::get('/dashboard/admin', [DashboardController::class, 'adminDashboard']);

    Route::post('/trips/daily', [TripCatalogController::class, 'saveDaily'])->middleware('one.assignment');
    Route::post('/trips/daily/{tripId}/cancel', [TripCatalogController::class, 'cancelDaily']);
    Route::post('/trips/daily/{tripId}/cancel-date', [TripCatalogController::class, 'cancelDailyDate']);
    Route::post('/trips/weekly', [TripCatalogController::class, 'saveWeekly'])->middleware('one.assignment');
    Route::post('/trips/weekly/{tripId}/cancel', [TripCatalogController::class, 'cancelWeekly']);
    Route::post('/offers/{kind}', [TripOfferController::class, 'save'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/offers/{kind}/{offerId}/end', [TripOfferController::class, 'end'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/private-trips/{tripId}/review', [PrivateTripController::class, 'review'])->middleware('one.assignment');
    Route::get('/private-trips/{tripId}/guide-options', [PrivateTripController::class, 'guideOptions']);
    Route::get('/private-trips/{tripId}/vehicle-options', [PrivateTripController::class, 'vehicleOptions']);

    Route::post('/places', [PlaceController::class, 'save']);
    Route::post('/guides/{licenseNumber}/verify', [GuideController::class, 'verify'])->middleware(['one.assignment', 'expiry.recheck']);
    // A verified guide's licence renewal (new date / document from the profile) is approved or rejected here
    Route::post('/guides/{licenseNumber}/licence-renewal', [GuideController::class, 'licenceRenewal'])->middleware('expiry.recheck');
    // The guide's licence document itself (lists carry only a marker, since the file is several MB)
    Route::get('/guides/{licenseNumber}/certificate', [GuideController::class, 'certificate']);
    Route::get('/tourists', [TouristController::class, 'index']);
    Route::put('/tourists/{touristId}/status', [TouristController::class, 'updateStatus']);
    Route::post('/hotels', [FacilityController::class, 'saveHotel'])->middleware('expiry.recheck');
    Route::post('/restaurants', [FacilityController::class, 'saveRestaurant'])->middleware('expiry.recheck');
    Route::post('/malls', [FacilityController::class, 'saveMall'])->middleware('expiry.recheck');
    Route::post('/beaches', [\App\Http\Controllers\Api\ExploreController::class, 'saveBeach']);
    Route::post('/handicrafts', [\App\Http\Controllers\Api\ExploreController::class, 'saveHandicraft']);
    Route::post('/experiences/{experienceId}/status', [\App\Http\Controllers\Api\ExperienceController::class, 'setStatus']);
    Route::post('/souvenirs', [\App\Http\Controllers\Api\ExperienceController::class, 'saveSouvenir']);
    Route::post('/trips/{type}/{tripId}/highlights', [\App\Http\Controllers\Api\TripHighlightController::class, 'save'])->where('type', 'daily|weekly|multi_day');
    Route::delete('/trip-highlights/{highlightId}', [\App\Http\Controllers\Api\TripHighlightController::class, 'destroy'])->whereNumber('highlightId');
    Route::post('/restaurants/{facilityId}/branches', [\App\Http\Controllers\Api\RestaurantBranchController::class, 'save']);
    Route::delete('/restaurant-branches/{branchId}', [\App\Http\Controllers\Api\RestaurantBranchController::class, 'destroy'])->whereNumber('branchId');
    // The admin edits any account's data (not the password, sign-in e-mail or identity numbers)
    Route::get('/admin/stats', [\App\Http\Controllers\Api\AdminStatsController::class, 'index']);
    Route::get('/admin/advertisers', [\App\Http\Controllers\Api\AdminAccountController::class, 'advertisers']);
    Route::put('/admin/advertisers/{id}/status', [\App\Http\Controllers\Api\AdminAccountController::class, 'advertiserStatus'])->whereNumber('id');
    Route::put('/admin/accounts/{role}/{id}', [\App\Http\Controllers\Api\AdminAccountController::class, 'update'])
        ->whereIn('role', ['tourist', 'guide', 'driver', 'advertiser'])->middleware('expiry.recheck');
    Route::post('/events', [EventController::class, 'create']);
    Route::post('/events/{eventId}/review', [EventController::class, 'review']);
    Route::get('/events/{eventId}/orders', [EventController::class, 'orders']);
    Route::post('/transport/companies', [TransportController::class, 'saveCompany'])->middleware('expiry.recheck');

    Route::get('/bookings/ticket/{code}', [BookingController::class, 'findTicket']);
    Route::get('/bookings/{kind}', [BookingController::class, 'index'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/bookings/{kind}/{bookingId}/payment', [BookingController::class, 'setPayment'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/bookings/{kind}/{bookingId}/attendance', [BookingController::class, 'setAttendance'])->whereIn('kind', ['daily', 'weekly']);
    Route::post('/bookings/{kind}/{bookingId}/check-in', [BookingController::class, 'checkIn'])->whereIn('kind', ['daily', 'weekly']);

    // Super-admin only: manage admin accounts & permissions
    Route::get('/admin/admins', [AdminUserController::class, 'index']);
    Route::post('/admin/admins', [AdminUserController::class, 'store']);
    Route::put('/admin/admins/{id}/permissions', [AdminUserController::class, 'updatePermissions']);
    Route::post('/admin/admins/{id}/delete', [AdminUserController::class, 'destroy']);
});

// --- Authenticated User Profile ---
Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});
