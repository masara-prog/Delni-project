import 'package:flutter_test/flutter_test.dart';
import 'package:delni_app/models.dart';

void main() {
  test('trip card quote comes from featured_review', () {
    final t = Trip.fromJson({
      'daily_trip_id': 'DT-1',
      'trip_title': 'رحلة',
      'rating_avg': 4.5,
      'reviews_count': 2,
      'featured_review': {'tourist_name': 'مصباح', 'stars_rating': 5, 'comment_text': '  تنظيم ممتاز  '},
    }, 'daily');
    expect(t.featuredReviewName, 'مصباح');
    expect(t.featuredReviewText, 'تنظيم ممتاز');
    expect(t.featuredReviewStars, 5);
  });

  test('no featured_review leaves the quote empty', () {
    final t = Trip.fromJson({'daily_trip_id': 'DT-2', 'trip_title': 'رحلة', 'featured_review': null}, 'daily');
    expect(t.featuredReviewText, isEmpty);
    expect(t.featuredReviewName, isEmpty);
  });
}
