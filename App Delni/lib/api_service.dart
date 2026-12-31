import 'core/content_translator.dart';
import 'dart:convert';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import 'models.dart';
import 'models_extra.dart';

/// Result of a write operation against the Laravel API.
class ApiResult {
  final bool success;
  final String message;
  final String code;

  /// The server's name for a refusal the app answers with a question (e.g. already_booked).
  final String errorCode;

  ApiResult(this.success, this.message, {this.code = '', this.errorCode = ''});
}

class ApiService {
  // Candidate server bases:
  // 1. 127.0.0.1 (Reverse port forwarding over USB cable via ADB - highest speed & 100% reliable)
  // 2. 172.20.10.2 (Current Wi-Fi / Hotspot IP)
  // 3. 192.168.0.102 (Alternate local Wi-Fi IP)
  // 4. 10.0.2.2 (Android Emulator)
  static String baseUrl = 'http://127.0.0.1:8000/api';
  static bool isConnectedToLiveDb = true;

  static final List<String> candidateUrls = [
    'http://127.0.0.1:8000/api',
    'http://192.168.1.180:8000/api',
    'http://10.0.2.2:8000/api',
    'http://172.20.10.2:8000/api',
    'http://192.168.0.102:8000/api',
  ];

  static void setServerIp(String ipWithPort) {
    baseUrl = 'http://$ipWithPort/api';
  }

  /// Auto-probe candidate servers to connect to the active backend
  static Future<bool> testAndConnect() async {
    // First try current baseUrl
    if (await _pingUrl(baseUrl)) {
      isConnectedToLiveDb = true;
      return true;
    }

    // In a browser (the app opened from another device on the same network), the server runs on the computer
    // that served the page, so its address is tried first
    final pageHost = kIsWeb ? Uri.base.host : '';
    final fromPage = pageHost.isEmpty ? <String>[] : ['http://$pageHost:8000/api'];

    // Otherwise probe all candidates
    for (final candidate in [...fromPage, ...candidateUrls]) {
      if (candidate == baseUrl) continue;
      if (await _pingUrl(candidate)) {
        baseUrl = candidate;
        isConnectedToLiveDb = true;
        return true;
      }
    }

    isConnectedToLiveDb = false;
    return false;
  }


  static Future<bool> _pingUrl(String url) async {
    try {
      final res = await http.get(Uri.parse('$url/health')).timeout(const Duration(milliseconds: 1500));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  /// The server root (baseUrl without /api), where uploaded files are served (/uploads/...).
  static String get serverOrigin => baseUrl.endsWith('/api') ? baseUrl.substring(0, baseUrl.length - 4) : baseUrl;

  /// Set by the app's language switch so the app's own fallback messages follow the chosen language.
  static bool english = false;
  static String _m(String ar, String en) => english ? en : ar;

  /// A server sentence in the app's language (the server writes Arabic; English mode asks POST /translate).
  static Future<String> _tr(String s) async => english && s.isNotEmpty ? await ContentTranslator.text(s, baseUrl) : s;

  // --- Authentication & Actors ---
  static UserSession? currentSession;

  static bool get _isTourist =>
      currentSession != null && currentSession!.role == 'tourist' && !currentSession!.isGuest && currentSession!.token != null;

  /// Headers for authenticated Laravel requests (Sanctum bearer token).
  static Map<String, String> _authHeaders() => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (currentSession?.token != null) 'Authorization': 'Bearer ${currentSession!.token}',
      };

  /// Readable message from a Laravel error body (validation errors listed field by field).
  static String _errorMessage(http.Response res) {
    try {
      final dynamic data = json.decode(res.body);
      if (data is Map && data['errors'] is Map) {
        final messages = (data['errors'] as Map).values.expand((v) => v is List ? v : [v]).join(' - ');
        if (messages.isNotEmpty) return messages;
      }
      if (data is Map && data['message'] != null) return data['message'].toString();
      if (data is Map && data['error'] != null) return data['error'].toString();
    } catch (_) {}
    if (res.statusCode == 401) return _m('انتهت الجلسة أو لم يتم تسجيل الدخول، يرجى تسجيل الدخول من جديد', 'Your session has ended, please sign in again');
    if (res.statusCode == 403) return _m('ليست لديك صلاحية لتنفيذ هذا الإجراء', 'You are not allowed to do this');
    return _m('تعذر إتمام العملية على خادم دلّني', 'The Delni server could not complete the request');
  }

  static String get offlineMessage =>
      _m('تعذر الاتصال بخادم دلّني، تحقق من اتصالك ثم أعد المحاولة', 'Could not reach the Delni server. Check your connection and try again');

  /// GET a JSON body. Returns null when the server cannot be reached or answers with an error.
  static Future<dynamic> _getJson(String path, {bool auth = false, int seconds = 6, Set<String> keep = const {}}) async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl$path'), headers: auth ? _authHeaders() : {'Accept': 'application/json'})
          .timeout(Duration(seconds: seconds));
      if (res.statusCode == 200) {
        isConnectedToLiveDb = true;
        final dynamic data = json.decode(res.body);
        // English mode: titles, descriptions, names and notifications in English ([keep]: data the user edits)
        return english ? await ContentTranslator.translateJson(data, baseUrl, skipKeys: keep) : data;
      }
    } catch (_) {}
    return null;
  }

  /// A list endpoint answering {data: [...]} or a bare list. Null on failure.
  static Future<List<T>?> _getList<T>(String path, T Function(Map<String, dynamic>) parse,
      {bool auth = false, int seconds = 6}) async {
    final decoded = await _getJson(path, auth: auth, seconds: seconds);
    if (decoded == null) return null;
    final list = decoded is List ? decoded : (decoded is Map ? decoded['data'] : null);
    return jMaps(list).map(parse).toList();
  }

  /// POST/PUT with the session token. [okCodes] are the success statuses of that endpoint.
  static Future<ApiResult> _send(String method, String path, Map<String, dynamic> body,
      {List<int> okCodes = const [200, 201], String Function(dynamic data)? code}) async {
    try {
      final uri = Uri.parse('$baseUrl$path');
      final encoded = json.encode(body);
      final res = await (method == 'PUT'
              ? http.put(uri, headers: _authHeaders(), body: encoded)
              : http.post(uri, headers: _authHeaders(), body: encoded))
          .timeout(const Duration(seconds: 12));
      if (okCodes.contains(res.statusCode)) {
        final dynamic data = json.decode(res.body);
        final ok = data is! Map || (data['status'] != 'error' && data['success'] != false);
        if (ok) {
          return ApiResult(true, await _tr(data is Map ? jStr(data['message']) : ''), code: code != null ? code(data) : '');
        }
      }
      return ApiResult(false, await _tr(_errorMessage(res)), errorCode: _errorCode(res));
    } catch (_) {
      return ApiResult(false, offlineMessage);
    }
  }

  static String _errorCode(http.Response res) {
    try {
      final dynamic data = json.decode(res.body);
      return data is Map ? jStr(data['code']) : '';
    } catch (_) {
      return '';
    }
  }

  // --- Public catalog (null = could not load) ---
  static Future<List<Trip>?> fetchDailyTrips() => _getList('/trips/daily', (j) => Trip.fromJson(j, 'daily'));

  static Future<List<Trip>?> fetchWeeklyTrips() => _getList('/trips/weekly', (j) => Trip.fromJson(j, 'weekly'));

  static Future<List<Hotel>?> fetchHotels() => _getList('/hotels', Hotel.fromJson);

  static Future<List<Restaurant>?> fetchRestaurants() => _getList('/restaurants', Restaurant.fromJson);

  static Future<List<Mall>?> fetchMalls() => _getList('/malls', Mall.fromJson);

  // --- Events (approved promotions) and their tickets (cash at the entrance) ---
  static Future<List<DelniEvent>?> fetchEvents() => _getList('/events', DelniEvent.fromJson);

  /// Ticket types with what is left on [date]; null and a reason when the day cannot be booked.
  static Future<({List<EventTicketType>? types, String error})> fetchEventAvailability(String eventId, String date) async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/events/${Uri.encodeComponent(eventId)}/availability?date=$date'), headers: {'Accept': 'application/json'})
          .timeout(const Duration(seconds: 10));
      if (res.statusCode == 200) {
        final data = json.decode(res.body);
        return (types: jMaps(data['data']?['types']).map(EventTicketType.fromJson).toList(), error: '');
      }
      return (types: null, error: await _tr(_errorMessage(res)));
    } catch (_) {
      return (types: null, error: offlineMessage);
    }
  }

  /// Books tickets for one day; the result's code is the ticket code.
  static Future<ApiResult> bookEventTickets(String eventId, String date, Map<int, int> quantities) => _send(
        'POST',
        '/events/${Uri.encodeComponent(eventId)}/tickets',
        {
          'visit_date': date,
          'items': [for (final e in quantities.entries) if (e.value > 0) {'ticket_type_id': e.key, 'quantity': e.value}],
        },
        code: (d) => d is Map && d['data'] is Map ? jStr(d['data']['order_id']) : '',
      );

  static Future<List<EventOrder>?> fetchMyEventTickets() => _getList('/my/event-tickets', EventOrder.fromJson, auth: true, seconds: 10);

  static Future<ApiResult> cancelEventTicket(String orderId) =>
      _send('POST', '/my/event-tickets/${Uri.encodeComponent(orderId)}/cancel', {});

  static Future<List<Guide>?> fetchGuides() => _getList('/guides', Guide.fromJson);

  static Future<List<Place>?> fetchPlaces() => _getList('/places', Place.fromJson);

  /// Public profile of one verified guide (rating and completed tours).
  static Future<Guide?> fetchGuide(String licenseNumber) async {
    final data = await _getJson('/guides/${Uri.encodeComponent(licenseNumber)}');
    return data is Map && data['data'] is Map ? Guide.fromJson(jMap(data['data'])) : null;
  }

  // --- Bookable run dates of a daily trip (GET /trips/daily/{id}/availability) ---
  /// Null when the server cannot be reached or the trip is no longer open.
  static Future<List<DepartureDate>?> fetchDailyDepartures(String dailyTripId) async {
    final data = await _getJson('/trips/daily/${Uri.encodeComponent(dailyTripId)}/availability');
    if (data is! Map) return null;
    return jMaps(data['data']).map(DepartureDate.fromJson).toList();
  }

  // --- Booking (signed-in tourist only) ---
  /// Daily trips need [tripDate] (one of fetchDailyDepartures dates).
  static Future<ApiResult> createBooking({
    required String tripId,
    required String tripType,
    required int seats,
    String? tripDate,
    bool seniorAck = false, // a tourist of 70 or more accepted the caution (required by the server)
    bool sameDayOk = false, // another trip on the same days, and both are really wanted
    bool addSeats = false, // already booked on this trip and date, and more seats are really wanted
  }) async {
    if (!_isTourist) {
      return ApiResult(false, _m('يجب تسجيل الدخول بحساب سائح لإتمام الحجز', 'Sign in with a tourist account to book'));
    }
    final isWeekly = tripType == 'weekly';
    if (!isWeekly && (tripDate == null || tripDate.isEmpty)) {
      return ApiResult(false, _m('يرجى اختيار يوم الانطلاق قبل الحجز', 'Please choose a departure day first'));
    }
    return _send(
      'POST',
      isWeekly ? '/bookings/weekly' : '/bookings/daily',
      {
        isWeekly ? 'weekly_trip_id' : 'daily_trip_id': tripId,
        if (!isWeekly) 'trip_date': tripDate,
        'number_of_seats': seats,
        if (seniorAck) 'senior_ack': true,
        if (addSeats) 'add_seats': true,
        if (sameDayOk) 'same_day_ok': true,
      },
      okCodes: [201],
      code: (d) => d is Map ? jStr(d['booking_id']) : '',
    );
  }

  /// The tourist's own daily and weekly bookings (GET /bookings/tourist/{id}). Null on failure.
  static Future<List<Booking>?> fetchMyBookings() async {
    if (!_isTourist || currentSession!.identifier == null) return null;
    final data = await _getJson('/bookings/tourist/${Uri.encodeComponent(currentSession!.identifier!)}', auth: true);
    if (data is! Map) return null;
    final list = [
      ...jMaps(data['daily']).map((j) => Booking.fromJson(j, 'daily')),
      ...jMaps(data['weekly']).map((j) => Booking.fromJson(j, 'weekly')),
    ];
    list.sort((a, b) => b.bookingDate.compareTo(a.bookingDate));
    return list;
  }

  // --- Trip reviews (the tourist's history) ---
  /// The stars and comment this tourist gave, by trip id. Null when the server cannot be reached.
  static Future<Map<String, (int, String)>?> fetchMyTripReviews() async {
    if (!_isTourist || currentSession!.identifier == null) return null;
    final data = await _getJson('/reviews?tourist_id=${Uri.encodeComponent(currentSession!.identifier!)}', auth: true);
    if (data is! Map) return null;
    return {
      for (final r in jMaps(data['data']))
        if (jStr(r['trip_id']).isNotEmpty) jStr(r['trip_id']): (jInt(r['stars_rating']), jStr(r['comment_text'])),
    };
  }

  /// Published reviews of one trip, newest first: (stars, comment, tourist name, date).
  static Future<List<(int, String, String, String)>?> fetchTripReviews(Trip t) async {
    final data = await _getJson('/reviews?type=${t.isWeekly ? 'weekly' : 'daily'}&trip_id=${Uri.encodeComponent(t.id)}');
    if (data is! Map) return null;
    return [
      for (final r in jMaps(data['data']))
        (jInt(r['stars_rating']), jStr(r['comment_text']), jStr(r['tourist_name']), jStr(r['created_at'])),
    ];
  }

  /// Rates a finished trip (sending again changes the earlier review). The server accepts it only from a
  /// tourist whose attendance was recorded, after the trip is over.
  static Future<ApiResult> submitTripReview(Booking b, {required int stars, String comment = ''}) => _send('POST', '/reviews', {
        'tourist_id': currentSession?.identifier ?? '',
        'trip_id': b.tripId,
        'type': b.kind,
        'stars_rating': stars,
        if (comment.trim().isNotEmpty) 'comment_text': comment.trim(),
      });

  static Future<ApiResult> cancelBooking(Booking b) =>
      _send('POST', '/bookings/${b.kind}/${Uri.encodeComponent(b.id)}/cancel', {});

  // --- Private (VIP) trips (signed-in tourist only) ---
  static Future<ApiResult> requestPrivateTrip({
    required List<String> placeIds,
    required String departureCity,
    required int companions,
    required String preferredStartDate,
    required int durationDays,
    String? guideLicenseNumber,
    String notes = '',
    bool seniorAck = false,
  }) async {
    if (!_isTourist) {
      return ApiResult(false, _m('يجب تسجيل الدخول بحساب سائح لإرسال طلب الرحلة الخاصة', 'Sign in with a tourist account to request a private trip'));
    }
    return _send(
      'POST',
      '/private-trips',
      {
        'place_ids': placeIds,
        'departure_city': departureCity,
        'preferred_start_date': preferredStartDate,
        'duration_days': durationDays,
        'number_of_companions': companions,
        if (guideLicenseNumber != null && guideLicenseNumber.isNotEmpty) 'guide_license_number': guideLicenseNumber,
        if (notes.trim().isNotEmpty) 'customer_requirements': notes.trim(),
        if (seniorAck) 'senior_ack': true,
      },
      okCodes: [201],
      code: (d) => d is Map ? jStr(d['trip_id']) : '',
    );
  }

  static Future<List<PrivateTripRequest>?> fetchMyPrivateTrips() async {
    if (!_isTourist) return null;
    return _getList('/private-trips', PrivateTripRequest.fromJson, auth: true);
  }

  /// Confirm a quoted private trip or cancel it ([decision] is PrivateTripRequest.confirmed / cancelledByTourist).
  static Future<ApiResult> decidePrivateTrip(String tripId, String decision) =>
      _send('POST', '/private-trips/${Uri.encodeComponent(tripId)}/decision', {'decision': decision});

  // --- Notifications (recipient = the signed-in account) ---
  static Future<List<AppNotification>?> fetchNotifications() =>
      // The first load of the day also runs the server's daily checks, and phone networks are slower: allow more time
      _getList('/notifications', AppNotification.fromJson, auth: true, seconds: 15);

  static Future<int> fetchUnreadCount() async {
    final data = await _getJson('/notifications/unread-count', auth: true, seconds: 4);
    return data is Map ? jInt(data['count']) : 0;
  }

  // --- Favourites (tourist only) ---

  /// The tourist's saved items with their name and picture. Null when they could not be loaded.
  static Future<List<FavoriteItem>?> fetchFavorites() async {
    if (!_isTourist || currentSession!.identifier == null) return null;
    final id = Uri.encodeQueryComponent(currentSession!.identifier!);
    return _getList('/favorites?tourist_id=$id', FavoriteItem.fromJson, auth: true);
  }

  /// Adds the item, or removes it when already saved. [isFavorite] is the state on the server afterwards.
  static Future<({bool ok, bool isFavorite, String message})> toggleFavorite(String type, String itemId) async {
    if (!_isTourist || currentSession!.identifier == null) {
      return (ok: false, isFavorite: false, message: _m('المفضلة متاحة للسياح المسجلين فقط', 'Favourites are for signed-in tourists'));
    }
    try {
      final res = await http
          .post(Uri.parse('$baseUrl/favorites'),
              headers: _authHeaders(),
              body: json.encode({'tourist_id': currentSession!.identifier, 'item_type': type, 'item_id': itemId}))
          .timeout(const Duration(seconds: 10));
      if (res.statusCode == 200) {
        final data = json.decode(res.body);
        return (ok: true, isFavorite: data is Map && data['is_favorite'] == true, message: '');
      }
      return (ok: false, isFavorite: false, message: await _tr(_errorMessage(res)));
    } catch (_) {
      return (ok: false, isFavorite: false, message: offlineMessage);
    }
  }

  // --- «حقيبتي»: the signed-in tourist's bag, the same one as on the platform ---
  static Future<List<BagTrip>?> fetchBag() async => _isTourist ? _getList('/my/bag', BagTrip.fromJson, auth: true, seconds: 10) : null;

  /// Puts a thing in the bag, takes it out ([inBag] false) or checks it ([packed]).
  static Future<ApiResult> saveBagItem(String tripType, String tripId, String itemId, {bool? inBag, bool? packed}) =>
      _send('POST', '/my/bag', {
        'trip_type': tripType,
        'trip_id': tripId,
        'item_id': itemId,
        if (inBag != null) 'in_bag': inBag,
        if (packed != null) 'is_packed': packed,
      });

  static Future<ApiResult> markNotificationRead(String id) => _send('POST', '/notifications/read', {'id': id});

  static Future<ApiResult> markAllNotificationsRead() => _send('POST', '/notifications/read', {'all': true});

  // --- Forgotten password by email (POST /auth/forgot-password, then /auth/reset-password) ---
  static Future<ApiResult> requestPasswordCode({required String role, required String email}) =>
      _send('POST', '/auth/forgot-password', {'role': role, 'email': email});

  static Future<ApiResult> resetPassword({required String role, required String email, required String code, required String password}) =>
      _send('POST', '/auth/reset-password',
          {'role': role, 'email': email, 'code': code, 'password': password, 'password_confirmation': password});

  // --- Tourist profile (POST /auth/tourist/update-profile) ---
  static Future<ApiResult> updateTouristProfile({
    required String fullName,
    required String email,
    required String phone,
    String? newPassword,
    String? currentPassword,
    String? birthDate,
  }) async {
    if (!_isTourist) {
      return ApiResult(false, _m('يجب تسجيل الدخول بحساب سائح', 'Sign in with a tourist account'));
    }
    final result = await _send('POST', '/auth/tourist/update-profile', {
      'tourist_id': currentSession!.identifier,
      'full_name': fullName.trim(),
      'email': email.trim().toLowerCase(),
      'phone_number': phone.trim(),
      if (birthDate != null && birthDate.isNotEmpty) 'birth_date': birthDate,
      if (newPassword != null && newPassword.isNotEmpty) 'password': newPassword,
      // the server asks for the current password before it changes the password or the sign-in email
      if (currentPassword != null && currentPassword.isNotEmpty) 'current_password': currentPassword,
    });
    if (result.success) {
      currentSession = currentSession!.copyWith(name: fullName.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), birthDate: birthDate);
    }
    return result;
  }

  // --- Guide dashboard ---
  static Future<GuideDashboard?> fetchGuideDashboard() async {
    final id = currentSession?.identifier;
    if (id == null) return null;
    final data = await _getJson('/dashboard/guide/${Uri.encodeComponent(id)}', auth: true, seconds: 10, keep: const {'guide'});
    return data is Map && data['guide'] is Map ? GuideDashboard.fromJson(jMap(data)) : null;
  }

  /// [available] true = 'متاح', false = 'إجازة' (TourGuide::AVAILABILITY).
  static Future<ApiResult> setGuideAvailability(bool available) {
    final id = currentSession?.identifier ?? '';
    return _send('PUT', '/dashboard/guide/${Uri.encodeComponent(id)}', {'availability_status': available ? 'متاح' : 'إجازة'});
  }

  /// Saves the guide's own profile (PUT /dashboard/guide/{licence}); the server keeps a verified guide's identity locked.
  static Future<ApiResult> updateGuideProfile(Map<String, dynamic> fields) {
    final id = currentSession?.identifier ?? '';
    return _send('PUT', '/dashboard/guide/${Uri.encodeComponent(id)}', fields);
  }

  /// Accept or decline a trip assigned to the guide ([kind] daily / weekly / private).
  static Future<ApiResult> respondToTrip({required String kind, required String tripId, required bool accept, String reason = ''}) {
    final path = kind == 'private' ? '/private-trips/${Uri.encodeComponent(tripId)}/guide-response' : '/trips/$kind/${Uri.encodeComponent(tripId)}/guide-response';
    return _send('POST', path, {
      'license_number': currentSession?.identifier,
      'decision': accept ? 'accept' : 'decline',
      if (reason.trim().isNotEmpty) 'reason': reason.trim(),
    });
  }

  // --- Driver dashboard ---
  static Future<DriverDashboard?> fetchDriverDashboard() async {
    final id = currentSession?.identifier;
    if (id == null) return null;
    final data = await _getJson('/dashboard/driver/${Uri.encodeComponent(id)}', auth: true, seconds: 10);
    return data is Map && data['driver'] is Map ? DriverDashboard.fromJson(jMap(data)) : null;
  }

  /// The driver changes their own password (the current one is required), as on the platform.
  static Future<ApiResult> changeDriverPassword({required String current, required String next}) {
    final id = currentSession?.identifier ?? '';
    return _send('POST', '/transport/drivers/${Uri.encodeComponent(id)}/password', {'current_password': current, 'new_password': next});
  }

  /// The bus position while the trip is on the road (the server keeps only the latest one).
  static Future<ApiResult> reportBusLocation({required double lat, required double lng, double? speedKmh, double? heading, double? accuracy}) {
    final id = currentSession?.identifier ?? '';
    return _send('POST', '/transport/drivers/${Uri.encodeComponent(id)}/location', {
      'latitude': lat,
      'longitude': lng,
      if (speedKmh != null && speedKmh >= 0) 'speed_kmh': double.parse(speedKmh.toStringAsFixed(1)),
      if (heading != null && heading >= 0) 'heading': heading.round() % 360,
      if (accuracy != null) 'accuracy_m': accuracy.round(),
    });
  }

  /// Where a trip's bus is now ([kind] daily / weekly / private); null when it cannot be read.
  static Future<Map<String, dynamic>?> fetchTripLive(String kind, String tripId) async {
    final data = await _getJson('/trips/$kind/${Uri.encodeComponent(tripId)}/live', auth: true, seconds: 10);
    return data is Map && data['data'] is Map ? jMap(data['data']) : null;
  }

  static Future<ApiResult> updateDriverTripStage(String stage) {
    final id = currentSession?.identifier ?? '';
    return _send('POST', '/transport/drivers/${Uri.encodeComponent(id)}/trip-stage', {'stage': stage});
  }

  /// The tourist's birth date as the server returned it on the last token check (null: not known).
  static String? lastCheckedBirthDate;

  /// true: the token is accepted; false: the server rejected it (401/403); null: the server could not be reached.
  static Future<bool?> isTokenValid(String token) async {
    lastCheckedBirthDate = null;
    try {
      final res = await http.get(Uri.parse('$baseUrl/auth/me'), headers: {
        'Accept': 'application/json',
        'Authorization': 'Bearer $token',
      }).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        try {
          final user = jMap(jMap(json.decode(res.body))['user']);
          final birth = jStr(user['birth_date']);
          lastCheckedBirthDate = birth.length >= 10 ? birth.substring(0, 10) : '';
        } catch (_) {}
        return true;
      }
      if (res.statusCode == 401 || res.statusCode == 403) return false;
      return null;
    } catch (_) {
      return null;
    }
  }

  // --- Sign in / sign up ---
  static Future<AuthResult> login({
    required String role,
    required String login,
    required String password,
  }) async {
    try {
      if (!isConnectedToLiveDb) {
        await testAndConnect();
      }
      final res = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        // Same as the platform's sign-in: the e-mail in lower case and the password without the spaces a phone
        // keyboard may add around it (the server compares the password exactly)
        body: json.encode({
          'role': role,
          'login': login.trim().toLowerCase(),
          'password': password.trim(),
        }),
      ).timeout(const Duration(seconds: 8));

      final dynamic data = json.decode(res.body);
      if (res.statusCode == 200 && data['status'] == 'success') {
        final user = jMap(data['user']);
        final session = UserSession(
          role: role,
          name: jPick(user, ['full_name', 'name', 'organizer_name']),
          email: jStr(user['email']).isNotEmpty ? jStr(user['email']) : login.trim(),
          phone: jPick(user, ['phone_number', 'contact_phone']),
          identifier: role == 'advertiser' ? jStr(user['organizer_id']) : jPick(user, ['tourist_id', 'license_number', 'driver_license_number']),
          token: data['token'],
          birthDate: jStr(user['birth_date']).length >= 10 ? jStr(user['birth_date']).substring(0, 10) : '',
        );
        currentSession = session;
        return AuthResult(success: true, message: _m('تم تسجيل الدخول بنجاح', 'Signed in'), session: session);
      }
      if (data is Map && data['errors'] is Map) {
        return AuthResult(success: false, message: await _tr(_errorMessage(res)));
      }
      return AuthResult(
        success: false,
        message: data is Map && data['message'] != null
            ? await _tr(data['message'].toString())
            : _m('بيانات الدخول غير صحيحة، يرجى المحاولة ثانية', 'Incorrect sign-in details, please try again'),
        canResubmit: data is Map && data['can_resubmit'] == true,
      );
    } catch (e) {
      return AuthResult(success: false, message: offlineMessage);
    }
  }

  /// A rejected guide sends a new licence document and its expiry date: the server saves them on the guide
  /// and puts the application back under review.
  static Future<ApiResult> resubmitGuide({
    required String login,
    required String password,
    required String certificate,
    required String licenseExpiryDate,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('$baseUrl/auth/guide/resubmit'),
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: json.encode({
          'login': login.trim().toLowerCase(),
          'password': password.trim(),
          'digital_certificate_file': certificate,
          'license_expiry_date': licenseExpiryDate,
        }),
      ).timeout(const Duration(seconds: 40));
      final dynamic data = json.decode(res.body);
      if (res.statusCode == 200 && data is Map && data['success'] == true) {
        return ApiResult(true, await _tr(jStr(data['message'])));
      }
      return ApiResult(false, await _tr(_errorMessage(res)));
    } catch (_) {
      return ApiResult(false, offlineMessage);
    }
  }

  static Future<AuthResult> registerTourist({
    required String fullName,
    required String email,
    required String phone,
    required String passportNumber,
    required String password,
    required String birthDate,
  }) async {
    try {
      if (!isConnectedToLiveDb) {
        await testAndConnect();
      }
      final touristId = passportNumber.trim().toUpperCase();
      final res = await http.post(
        Uri.parse('$baseUrl/auth/register/tourist'),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: json.encode({
          'tourist_id': touristId,
          'full_name': fullName.trim(),
          'email': email.trim().toLowerCase(),
          'phone_number': phone.trim(),
          'password': password,
          'birth_date': birthDate,
        }),
      ).timeout(const Duration(seconds: 8));

      final dynamic data = json.decode(res.body);
      if ((res.statusCode == 200 || res.statusCode == 201) && data['status'] == 'success') {
        final session = UserSession(
          role: 'tourist',
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          identifier: touristId,
          token: data['token'],
          birthDate: birthDate,
        );
        currentSession = session;
        return AuthResult(success: true, message: await _tr(jStr(data['message'])), session: session);
      }
      return AuthResult(success: false, message: await _tr(_errorMessage(res)));
    } catch (e) {
      return AuthResult(success: false, message: offlineMessage);
    }
  }

  /// The account stays «قيد المراجعة» until the admin approves it (no token is issued).
  static Future<AuthResult> registerGuide({
    required String fullName,
    required String licenseNumber,
    required String licenseExpiryDate,
    required String birthDate,
    required String phone,
    required String email,
    required String password,
    required double pricePerDay,
    required int experienceYears,
    required String gender,
    required String bio,
    required List<String> placeIds,
    required List<String> workingDays,
    required bool speaksEnglish,
    required bool speaksFrench,
    required bool speaksItalian,
    String? avatar,
    String? digitalCertificateFile,
  }) async {
    try {
      if (!isConnectedToLiveDb) {
        await testAndConnect();
      }

      final res = await http.post(
        Uri.parse('$baseUrl/auth/register/guide'),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: json.encode({
          'license_number': licenseNumber.trim().toUpperCase(),
          'license_expiry_date': licenseExpiryDate,
          'birth_date': birthDate,
          'full_name': fullName.trim(),
          'phone_number': phone.trim(),
          'email': email.trim().toLowerCase(),
          'password': password,
          'price_per_day': pricePerDay,
          'years_of_experience': experienceYears,
          'gender': gender,
          'bio': bio.trim(),
          'place_ids': placeIds,
          'working_days': workingDays,
          'speaks_english': speaksEnglish,
          'speaks_french': speaksFrench,
          'speaks_italian': speaksItalian,
          'avatar': avatar,
          'digital_certificate_file': digitalCertificateFile,
        }),
      ).timeout(const Duration(seconds: 20));

      final dynamic data = json.decode(res.body);
      if ((res.statusCode == 200 || res.statusCode == 201) && data['status'] == 'success') {
        return AuthResult(success: true, message: await _tr(jStr(data['message'])));
      }
      return AuthResult(success: false, message: await _tr(_errorMessage(res)));
    } catch (e) {
      return AuthResult(success: false, message: offlineMessage);
    }
  }

  /// Ends the session on the server too (POST /auth/logout expires the token), then forgets it locally.
  // --- Beaches, handicrafts, experiences, souvenirs, discount pass ---
  static Future<List<ExploreEntry>?> fetchBeaches() => _getList('/beaches', ExploreEntry.beach);
  static Future<List<ExploreEntry>?> fetchHandicrafts() => _getList('/handicrafts', ExploreEntry.craft);

  /// type: daily / weekly / hotel / restaurant / mall / event
  static Future<List<TouristExperience>?> fetchExperiences(String type, String id) =>
      _getList('/experiences?type=$type&id=${Uri.encodeComponent(id)}', TouristExperience.fromJson, auth: true);

  /// Photos as data URLs (data:image/jpeg;base64,...); the comment is optional. Longer timeout: photos are uploaded.
  static Future<ApiResult> addExperience({required String type, required String itemId, String comment = '', List<String> photos = const []}) async {
    if (!_isTourist) return ApiResult(false, _m('سجّل الدخول بحساب سائح لمشاركة تجربتك', 'Sign in as a tourist to share your experience'));
    try {
      final res = await http
          .post(Uri.parse('$baseUrl/experiences'), headers: _authHeaders(),
              body: json.encode({'type': type, 'item_id': itemId, if (comment.trim().isNotEmpty) 'comment_text': comment.trim(), 'photos': photos}))
          .timeout(const Duration(seconds: 90));
      if (res.statusCode == 200 || res.statusCode == 201) {
        return ApiResult(true, await _tr(jStr(jMap(json.decode(res.body))['message'])));
      }
      return ApiResult(false, await _tr(_errorMessage(res)));
    } catch (_) {
      return ApiResult(false, offlineMessage);
    }
  }

  /// «لا تفوّتها»: the admin's suggestions for a trip (daily / weekly)
  static Future<List<TripHighlight>?> fetchTripHighlights(String tripType, String tripId) =>
      _getList('/trips/${tripType == 'daily' ? 'daily' : 'weekly'}/${Uri.encodeComponent(tripId)}/highlights', TripHighlight.fromJson);

  static Future<List<Souvenir>?> fetchTripSouvenirs(String tripType, String tripId) =>
      _getList('/souvenirs?trip_type=$tripType&trip_id=${Uri.encodeComponent(tripId)}', Souvenir.fromJson);

  /// kind: hotel / restaurant / event. Signed-in tourists only.
  static Future<({DiscountPass? pass, String error})> issueDiscountPass(String kind, String id) async {
    if (!_isTourist) return (pass: null, error: _m('سجّل الدخول بحساب سائح للحصول على بطاقة الخصم', 'Sign in as a tourist to get the discount pass'));
    try {
      final res = await http
          .post(Uri.parse('$baseUrl/discount-pass'), headers: _authHeaders(), body: json.encode({'kind': kind, 'id': id}))
          .timeout(const Duration(seconds: 12));
      if (res.statusCode == 200 || res.statusCode == 201) {
        return (pass: DiscountPass.fromJson(jMap(jMap(json.decode(res.body))['data'])), error: '');
      }
      return (pass: null, error: await _tr(_errorMessage(res)));
    } catch (_) {
      return (pass: null, error: offlineMessage);
    }
  }

  // --- Advertiser («شريك إعلاني»): an organiser account that only sends promotional ads for review ---
  static Future<AuthResult> registerAdvertiser({
    required String organizerName,
    required String organizerType,
    required String contactPerson,
    required String phone,
    required String email,
    String licenseNumber = '',
    required String password,
  }) async {
    try {
      final res = await http
          .post(Uri.parse('$baseUrl/auth/register/advertiser'),
              headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
              body: json.encode({
                'organizer_name': organizerName.trim(),
                'organizer_type': organizerType,
                'contact_person': contactPerson.trim(),
                'contact_phone': phone,
                'email': email.trim().toLowerCase(),
                if (licenseNumber.trim().isNotEmpty) 'license_number': licenseNumber.trim(),
                'password': password.trim(),
              }))
          .timeout(const Duration(seconds: 15));
      final dynamic data = json.decode(res.body);
      if ((res.statusCode == 200 || res.statusCode == 201) && data is Map && data['status'] == 'success') {
        final user = jMap(data['user']);
        final session = UserSession(
          role: 'advertiser',
          name: jStr(user['organizer_name']),
          email: jStr(user['email']),
          phone: jStr(user['contact_phone']),
          identifier: jStr(user['organizer_id']),
          token: jStr(data['token']),
        );
        currentSession = session;
        return AuthResult(success: true, message: await _tr(jStr(data['message'])), session: session);
      }
      return AuthResult(success: false, message: await _tr(_errorMessage(res)));
    } catch (_) {
      return AuthResult(success: false, message: offlineMessage);
    }
  }

  /// The advertiser's account status from the last [fetchMyAds]: «مقيّد» hides their ads and stops new ones.
  static String advertiserStatus = 'نشط';

  static Future<List<AdvertiserAd>?> fetchMyAds() async {
    final decoded = await _getJson('/my/events', auth: true, seconds: 6);
    if (decoded == null) return null;
    if (decoded is Map && decoded['account_status'] != null) advertiserStatus = jStr(decoded['account_status']);
    final list = decoded is List ? decoded : (decoded is Map ? decoded['data'] : null);
    return jMaps(list).map(AdvertiserAd.fromJson).toList();
  }

  /// The ad form (without the organiser part, which the server takes from the account). Images as data URLs.
  static Future<ApiResult> createAdvertiserAd(Map<String, dynamic> body) async {
    try {
      final res = await http
          .post(Uri.parse('$baseUrl/my/events'), headers: _authHeaders(), body: json.encode(body))
          .timeout(const Duration(seconds: 90));
      if (res.statusCode == 200 || res.statusCode == 201) {
        return ApiResult(true, await _tr(jStr(jMap(json.decode(res.body))['message'])));
      }
      return ApiResult(false, await _tr(_errorMessage(res)));
    } catch (_) {
      return ApiResult(false, offlineMessage);
    }
  }

  static Future<void> logout() async {
    final session = currentSession;
    currentSession = null;
    if (session?.token == null) return;
    try {
      await http.post(
        Uri.parse('$baseUrl/auth/logout'),
        headers: {'Accept': 'application/json', 'Authorization': 'Bearer ${session!.token}'},
      ).timeout(const Duration(seconds: 4));
    } catch (_) {}
  }
}
