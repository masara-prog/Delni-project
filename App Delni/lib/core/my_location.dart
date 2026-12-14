import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

import 'nearby.dart';

enum LocState { idle, locating, ready, denied }

/// The tourist's position, shared by the hotels and restaurants lists so the device is asked only once.
/// It comes from the device location, or, when that is refused or unavailable, from a city the tourist picks.
class MyLocation extends ChangeNotifier {
  MyLocation._();
  static final MyLocation instance = MyLocation._();

  LocState state = LocState.idle;
  LatLng? at;

  /// Set when the position is a picked city's centre rather than the device location.
  String? city;

  bool get approx => city != null;

  Future<void> locate() async {
    if (state == LocState.locating) return;
    state = LocState.locating;
    notifyListeners();
    try {
      if (!await Geolocator.isLocationServiceEnabled()) throw 'location service off';
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) throw 'permission denied';
      final p = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium, timeLimit: Duration(seconds: 15)),
      );
      at = LatLng(p.latitude, p.longitude);
      city = null;
      state = LocState.ready;
    } catch (_) {
      // Keep an earlier position (a picked city) if there is one
      state = at != null ? LocState.ready : LocState.denied;
    }
    notifyListeners();
  }

  void pickCity(String name) {
    final c = cityCenter(name);
    if (c == null) return;
    at = c;
    city = name;
    state = LocState.ready;
    notifyListeners();
  }
}
