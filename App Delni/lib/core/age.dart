/// Ages on Delni, from the birth date (the same limits as the platform and the server's AgeRules):
/// a tourist registers from 16 to 80 (from 70 a caution is shown before booking), a guide from 25 to 55.
const touristMinAge = 16;
const touristMaxAge = 80;
const touristCautionAge = 70;
const guideMinAge = 25;
const guideMaxAge = 55;

/// Completed years today.
int ageOn(DateTime birth, [DateTime? today]) {
  final t = today ?? DateTime.now();
  var age = t.year - birth.year;
  if (t.month < birth.month || (t.month == birth.month && t.day < birth.day)) age--;
  return age;
}

/// The age when it is 70 or more (caution for the tourist, a note for the guide), else null.
int? seniorAgeFrom(String birthDate) {
  final birth = DateTime.tryParse(birthDate);
  if (birth == null) return null;
  final age = ageOn(birth);
  return age >= touristCautionAge ? age : null;
}

/// Arabic and English message when a tourist's age is outside 16..80, else null.
(String, String)? touristAgeProblem(DateTime? birth) {
  if (birth == null) return ('يرجى تحديد تاريخ الميلاد', 'Please choose your date of birth');
  final age = ageOn(birth);
  if (age < touristMinAge) {
    return (
      'عذراً، التسجيل في «دلّني» متاح لمن أتمّ $touristMinAge سنة فأكثر. نتطلع لاستقبالك عند بلوغك السن المناسب.',
      'Sorry, Delni accounts are for people aged $touristMinAge or over.',
    );
  }
  if (age > touristMaxAge) {
    return ('عذراً، التسجيل متاح حتى عمر $touristMaxAge سنة حرصاً على سلامتكم في الرحلات.', 'Sorry, sign-up is open up to age $touristMaxAge for your safety on trips.');
  }
  return null;
}

/// Arabic and English message when a guide's age is outside 25..55, else null.
(String, String)? guideAgeProblem(DateTime? birth) {
  if (birth == null) return ('يرجى تحديد تاريخ الميلاد', 'Please choose your date of birth');
  final age = ageOn(birth);
  if (age < guideMinAge || age > guideMaxAge) {
    return ('التسجيل كمرشد سياحي متاح لمن تتراوح أعمارهم بين $guideMinAge و$guideMaxAge سنة.', 'Guides can register between ages $guideMinAge and $guideMaxAge.');
  }
  return null;
}
