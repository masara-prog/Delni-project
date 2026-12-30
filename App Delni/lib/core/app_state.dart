import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api_service.dart';
import '../models.dart';
import '../models_extra.dart';
import 'session_store.dart';

/// The public catalog shown to tourists, loaded from the Laravel API.
/// A list stays null until it loads; [failed] tells the screens the server could not be reached.
class CatalogStore extends ChangeNotifier {
  List<Trip>? trips;
  List<Hotel>? hotels;
  List<Restaurant>? restaurants;
  List<Mall>? malls;
  List<DelniEvent>? events;
  List<Guide>? guides;
  List<Place>? places;

  bool loading = false;
  bool failed = false;
  bool get loaded => trips != null;

  Future<void> load() async {
    if (loading) return;
    loading = true;
    notifyListeners();
    final connected = await ApiService.testAndConnect();
    if (connected) {
      final results = await Future.wait([
        ApiService.fetchDailyTrips(),
        ApiService.fetchWeeklyTrips(),
        ApiService.fetchHotels(),
        ApiService.fetchRestaurants(),
        ApiService.fetchGuides(),
        ApiService.fetchPlaces(),
        ApiService.fetchMalls(),
        ApiService.fetchEvents(),
      ]);
      final daily = results[0] as List<Trip>?;
      final weekly = results[1] as List<Trip>?;
      if (daily != null || weekly != null) trips = [...?daily, ...?weekly];
      // Suspended partners are not listed (same as the platform's hotels / restaurants pages)
      hotels = (results[2] as List<Hotel>?)?.where((h) => !h.isSuspended).toList() ?? hotels;
      restaurants = (results[3] as List<Restaurant>?)?.where((r) => !r.isSuspended).toList() ?? restaurants;
      guides = (results[4] as List<Guide>?) ?? guides;
      places = (results[5] as List<Place>?) ?? places;
      malls = (results[6] as List<Mall>?)?.where((m) => !m.isSuspended).toList() ?? malls;
      events = (results[7] as List<DelniEvent>?) ?? events;
      failed = daily == null && weekly == null;
    } else {
      failed = true;
    }
    loading = false;
    notifyListeners();
  }
}

/// The tourist's favourites. [keys] ("hotel:12") answers "is this saved?" for every heart in the app;
/// [items] holds the names and pictures for the favourites screen. A heart changes at once and goes back
/// if the server refuses.
class FavoritesStore extends ChangeNotifier {
  final Set<String> keys = {};
  List<FavoriteItem>? items;
  bool loading = false;
  bool failed = false;

  bool isSaved(String type, String id) => keys.contains('$type:$id');

  void clear() {
    keys.clear();
    items = null;
    failed = false;
    notifyListeners();
  }

  Future<void> load() async {
    if (loading) return;
    loading = true;
    notifyListeners();
    final list = await ApiService.fetchFavorites();
    loading = false;
    failed = list == null;
    if (list != null) {
      items = list;
      keys
        ..clear()
        ..addAll(list.map((f) => f.key));
    }
    notifyListeners();
  }

  /// Saves or removes the item. Returns the message to show when it failed, or null.
  Future<String?> toggle(String type, String id, {FavoriteItem? display}) async {
    final key = '$type:$id';
    final wasSaved = keys.contains(key);
    final before = items == null ? null : List<FavoriteItem>.of(items!);
    if (wasSaved) {
      keys.remove(key);
      items?.removeWhere((f) => f.key == key);
    } else {
      keys.add(key);
      if (display != null) items?.insert(0, display);
    }
    notifyListeners();
    final res = await ApiService.toggleFavorite(type, id);
    if (!res.ok || res.isFavorite == wasSaved) {
      // refused (or already changed elsewhere): show what the server has
      if (!res.ok) {
        wasSaved ? keys.add(key) : keys.remove(key);
        items = before;
        notifyListeners();
        return res.message;
      }
      await load();
      return null;
    }
    // added without the display details: fetch them for the favourites screen
    if (!wasSaved && display == null) load();
    return null;
  }
}

/// «حقيبتي»: what the tourist will take on each trip and what is already checked, shared by the trip page and the bag.
class BagStore extends ChangeNotifier {
  List<BagTrip>? trips;
  bool loading = false;
  bool failed = false;
  int _account = 0; // an answer that arrives after signing out is dropped

  /// Things of coming trips that are not checked yet (the number on the bag).
  int get remaining => (trips ?? const <BagTrip>[]).where((t) => !t.past).fold(0, (n, t) => n + t.items.length - t.packed);

  BagItem? find(String type, String tripId, String itemId) => trips
      ?.where((t) => t.type == type && t.tripId == tripId)
      .firstOrNull
      ?.items
      .where((i) => i.id == itemId)
      .firstOrNull;

  void clear() {
    _account++;
    trips = null;
    loading = false;
    failed = false;
    notifyListeners();
  }

  Future<void> load() async {
    if (loading) return;
    final account = _account;
    loading = true;
    notifyListeners();
    await _moveOldBags();
    final list = await ApiService.fetchBag();
    if (account != _account) return;
    loading = false;
    failed = list == null;
    if (list != null) trips = list;
    notifyListeners();
  }

  /// Bags kept on the phone before the bag was part of the account: sent once, then removed from the phone.
  Future<void> _moveOldBags() async {
    final prefs = await SharedPreferences.getInstance();
    for (final key in prefs.getKeys().where((k) => k.startsWith('delni_bag_')).toList()) {
      final m = RegExp(r'^delni_bag_(daily|weekly)_(.+)$').firstMatch(key);
      if (m == null) continue;
      var sent = true;
      for (final id in prefs.getStringList(key) ?? const <String>[]) {
        final res = await ApiService.saveBagItem(m[1]!, m[2]!, id, inBag: true, packed: true);
        if (!res.success && res.message == ApiService.offlineMessage) sent = false;
      }
      if (sent) await prefs.remove(key);
    }
  }

  /// Shows the change at once and saves it. Returns the message to show when it was refused, or null.
  Future<String?> save(String type, String tripId, String itemId, {bool? inBag, bool? packed}) async {
    final account = _account;
    if (inBag != true) {
      trips = [
        for (final t in trips ?? const <BagTrip>[])
          if (t.type != type || t.tripId != tripId)
            t
          else
            t.withItems([
              for (final i in t.items)
                if (i.id != itemId) i else if (inBag != false) i.withPacked(packed ?? i.packed),
            ]),
      ].where((t) => t.items.isNotEmpty).toList();
      notifyListeners();
    }
    final res = await ApiService.saveBagItem(type, tripId, itemId, inBag: inBag, packed: packed);
    // A new thing comes with its trip from the server; after a refusal the bag shows what is really saved
    if (account == _account && (inBag == true || !res.success)) {
      final list = await ApiService.fetchBag();
      if (list != null && account == _account) {
        trips = list;
        notifyListeners();
      }
    }
    return res.success ? null : res.message;
  }
}

/// Signed-in account, catalog and unread notifications, shared by every screen.
class AppState extends ChangeNotifier {
  UserSession? session;
  final catalog = CatalogStore();
  final favorites = FavoritesStore();
  final bag = BagStore();
  int unreadNotifications = 0;

  /// Selected tab of the tourist home (pages pushed on top can switch it, e.g. "view my tickets").
  final touristTab = ValueNotifier<int>(0);

  /// Selected section of the Explore tab (trips, landmarks, hotels, restaurants, guides).
  final exploreSection = ValueNotifier<int>(0);

  /// Section of the bookings tab to show: 0 tickets, 1 private trips (a notification can open either one).
  final bookingsSegment = ValueNotifier<int>(0);

  /// Selected tab of the guide dashboard (a trip notification opens "My trips").
  final guideTab = ValueNotifier<int>(0);

  /// Bumped after a booking or a private-trip request so the bookings tab reloads.
  final bookingsRevision = ValueNotifier<int>(0);

  void signIn(UserSession s) {
    session = s;
    ApiService.currentSession = s;
    unreadNotifications = 0;
    touristTab.value = 0;
    notifyListeners();
    refreshUnread();
    favorites.clear();
    bag.clear();
    if (s.isTourist) {
      favorites.load();
      bag.load();
    }
    // Kept on the phone: closing the app does not sign the user out
    SessionStore.save(s);
  }

  /// After the profile was saved on the server.
  void updateSession(UserSession s) {
    session = s;
    ApiService.currentSession = s;
    notifyListeners();
    SessionStore.save(s);
  }

  Future<void> signOut() async {
    session = null;
    unreadNotifications = 0;
    favorites.clear();
    bag.clear();
    notifyListeners();
    await SessionStore.clear();
    await ApiService.logout();
  }

  /// At start-up: the account saved on the phone, if its token is still accepted by the server.
  /// A rejected token (expired, or the account signed out elsewhere) is forgotten; with no server reachable
  /// the saved account is kept, so the app still opens where the user left it.
  Future<void> restoreSession() async {
    final saved = await SessionStore.load();
    if (saved == null) return;
    if (!saved.isGuest && saved.token != null) {
      final valid = await ApiService.isTokenValid(saved.token!);
      if (valid == false) {
        await SessionStore.clear();
        return;
      }
    }
    // The birth date may be missing (saved before it existed) or changed on the platform: take the server's
    final birth = ApiService.lastCheckedBirthDate;
    final restored = saved.isTourist && birth != null && birth != saved.birthDate ? saved.copyWith(birthDate: birth) : saved;
    if (!identical(restored, saved)) SessionStore.save(restored);
    session = restored;
    ApiService.currentSession = restored;
    notifyListeners();
    refreshUnread();
    if (restored.isTourist) {
      favorites.load();
      bag.load();
    }
  }

  Future<void> refreshUnread() async {
    // Every signed-in account has notifications, the advertiser too (ad reviewed, ad ending, account restricted)
    if (session == null || session!.isGuest) return;
    final count = await ApiService.fetchUnreadCount();
    if (count != unreadNotifications) {
      unreadNotifications = count;
      notifyListeners();
    }
  }

  void setUnread(int count) {
    unreadNotifications = count;
    notifyListeners();
  }
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);

  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;

  /// Without listening for changes (inside callbacks).
  static AppState read(BuildContext context) => context.getInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
