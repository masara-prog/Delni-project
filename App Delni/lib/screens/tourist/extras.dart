import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../api_service.dart';
import '../../core/age.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models_extra.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../shared/login_prompt.dart';

/* ========================================================================== */
/* «تجارب السياح»: photos and comments of a trip, hotel, restaurant, mall, ad  */
/* ========================================================================== */

/// Card that opens the experiences of one item. [type]: daily / weekly / hotel / restaurant / mall / event.
class ExperiencesTile extends StatefulWidget {
  const ExperiencesTile({super.key, required this.type, required this.id, required this.title});
  final String type;
  final String id;
  final String title;

  @override
  State<ExperiencesTile> createState() => _ExperiencesTileState();
}

class _ExperiencesTileState extends State<ExperiencesTile> {
  List<TouristExperience>? _items;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final list = await ApiService.fetchExperiences(widget.type, widget.id);
    if (mounted) setState(() => _items = list ?? []);
  }

  @override
  Widget build(BuildContext context) {
    final photos = (_items ?? []).expand((e) => e.photos).take(3).toList();
    final count = _items?.length;
    return AppCard(
      padding: const EdgeInsets.all(Gap.md),
      onTap: () async {
        await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ExperiencesScreen(type: widget.type, id: widget.id, title: widget.title)));
        _load();
      },
      child: Row(
        children: [
          SizedBox(
            width: photos.isEmpty ? 46 : 46.0 + (photos.length - 1) * 24,
            height: 46,
            child: photos.isEmpty
                ? const IconBubble(icon: Icons.photo_camera_outlined, size: 46)
                : Stack(children: [
                    for (var i = 0; i < photos.length; i++)
                      PositionedDirectional(
                        start: i * 24.0,
                        child: Container(
                          decoration: BoxDecoration(border: Border.all(color: Colors.white, width: 2), borderRadius: BorderRadius.circular(12)),
                          child: DelniImage(photos[i], width: 42, height: 42, borderRadius: BorderRadius.circular(10)),
                        ),
                      ),
                  ]),
          ),
          const SizedBox(width: Gap.md),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(context.tr('تجارب السياح', 'Tourist experiences'), style: AppText.h3),
              Text(
                count == null
                    ? '…'
                    : count == 0
                        ? context.tr('كن أول من يشارك صوره وتجربته', 'Be the first to share your photos')
                        : context.tr('$count تجربة بالصور من زوار حقيقيين', '$count experiences from real visitors'),
                style: AppText.caption,
              ),
            ]),
          ),
          const Icon(Icons.chevron_left_rounded, color: AppColors.mutedText),
        ],
      ),
    );
  }
}

class ExperiencesScreen extends StatefulWidget {
  const ExperiencesScreen({super.key, required this.type, required this.id, required this.title});
  final String type;
  final String id;
  final String title;

  @override
  State<ExperiencesScreen> createState() => _ExperiencesScreenState();
}

class _ExperiencesScreenState extends State<ExperiencesScreen> {
  List<TouristExperience>? _items;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final list = await ApiService.fetchExperiences(widget.type, widget.id);
    if (mounted) setState(() => _items = list ?? []);
  }

  Future<void> _share() async {
    final s = ApiService.currentSession;
    if (s == null || !s.isTourist) {
      await promptTouristLogin(context, reason: context.tr('سجّل الدخول لمشاركة صورك وتجربتك', 'Sign in to share your photos'));
      return;
    }
    final done = await showAppSheet<bool>(context, builder: (_) => _ShareSheet(type: widget.type, id: widget.id));
    if (done == true) _load();
  }

  void _view(List<String> photos, int index) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => _PhotoViewer(photos: photos, index: index)));
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    final all = (items ?? []).expand((e) => e.photos).toList();
    return Scaffold(
      appBar: AppBar(title: Text(context.tr('تجارب السياح', 'Tourist experiences'))),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _share,
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_a_photo_outlined),
        label: Text(context.tr('شارك تجربتك', 'Share yours'), style: const TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(Gap.page, Gap.md, Gap.page, 100),
                children: [
                  Text(widget.title, style: AppText.h2),
                  Text(context.tr('${items.length} تجربة · ${all.length} صورة', '${items.length} experiences · ${all.length} photos'), style: AppText.caption),
                  const SizedBox(height: Gap.md),
                  if (all.isNotEmpty)
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, mainAxisSpacing: 4, crossAxisSpacing: 4),
                      itemCount: all.length > 9 ? 9 : all.length,
                      itemBuilder: (_, i) => GestureDetector(
                        onTap: () => _view(all, i),
                        child: DelniImage(all[i], borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                  if (items.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 48),
                      child: Column(children: [
                        const Icon(Icons.forum_outlined, size: 48, color: AppColors.border),
                        const SizedBox(height: 8),
                        Text(context.tr('لا توجد تجارب بعد. شارك صورك وكن أول من يُلهم الزوار.', 'No experiences yet. Share yours first.'),
                            style: AppText.bodyMuted, textAlign: TextAlign.center),
                      ]),
                    ),
                  for (final e in items) ...[
                    const SizedBox(height: Gap.md),
                    AppCard(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Row(children: [
                          CircleAvatar(
                            radius: 18,
                            backgroundColor: AppColors.primarySoft,
                            child: Text(e.touristName.characters.first, style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.w800)),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(e.mine ? '${e.touristName} ${context.tr('(أنت)', '(you)')}' : e.touristName, style: AppText.label),
                              Text(e.createdAt.length >= 10 ? e.createdAt.substring(0, 10) : e.createdAt, style: AppText.caption),
                            ]),
                          ),
                        ]),
                        if (e.comment.isNotEmpty) ...[const SizedBox(height: 10), Text(e.comment, style: AppText.body)],
                        if (e.photos.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          SizedBox(
                            height: 96,
                            child: ListView.separated(
                              scrollDirection: Axis.horizontal,
                              itemCount: e.photos.length,
                              separatorBuilder: (_, __) => const SizedBox(width: 6),
                              itemBuilder: (_, i) => GestureDetector(
                                onTap: () => _view(e.photos, i),
                                child: DelniImage(e.photos[i], width: 96, height: 96, borderRadius: BorderRadius.circular(12)),
                              ),
                            ),
                          ),
                        ],
                      ]),
                    ),
                  ],
                ],
              ),
            ),
    );
  }
}

class _ShareSheet extends StatefulWidget {
  const _ShareSheet({required this.type, required this.id});
  final String type;
  final String id;

  @override
  State<_ShareSheet> createState() => _ShareSheetState();
}

class _ShareSheetState extends State<_ShareSheet> {
  static const _max = 6;
  final _comment = TextEditingController();
  final List<String> _photos = []; // data URLs
  bool _sending = false;
  String? _error;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  Future<void> _pick() async {
    try {
      final files = await ImagePicker().pickMultiImage(maxWidth: 1400, imageQuality: 78, limit: _max - _photos.length);
      for (final f in files.take(_max - _photos.length)) {
        final bytes = await f.readAsBytes();
        final mime = f.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
        _photos.add('data:$mime;base64,${base64Encode(bytes)}');
      }
      if (mounted) setState(() {});
    } catch (_) {
      if (mounted) setState(() => _error = context.tr('تعذر اختيار الصور', 'Could not pick the photos'));
    }
  }

  Future<void> _send() async {
    if (_photos.isEmpty && _comment.text.trim().isEmpty) {
      setState(() => _error = context.tr('أضف صورة واحدة على الأقل أو اكتب تعليقاً', 'Add a photo or write a comment'));
      return;
    }
    setState(() {
      _sending = true;
      _error = null;
    });
    final res = await ApiService.addExperience(type: widget.type, itemId: widget.id, comment: _comment.text, photos: _photos);
    if (!mounted) return;
    setState(() => _sending = false);
    if (res.success) {
      showAppSnack(context, res.message.isEmpty ? context.tr('نُشرت تجربتك', 'Shared') : res.message, tone: Tone.success);
      Navigator.of(context).pop(true);
    } else {
      setState(() => _error = res.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        SheetHeader(title: context.tr('شارك تجربتك', 'Share your experience'), subtitle: context.tr('حتى 6 صور، والتعليق اختياري', 'Up to 6 photos; the comment is optional'), icon: Icons.add_a_photo_outlined),
        const SizedBox(height: Gap.lg),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (var i = 0; i < _photos.length; i++)
            Stack(children: [
              ClipRRect(borderRadius: BorderRadius.circular(12), child: Image.memory(base64Decode(_photos[i].split(',').last), width: 76, height: 76, fit: BoxFit.cover)),
              PositionedDirectional(
                top: 2,
                end: 2,
                child: InkWell(
                  onTap: () => setState(() => _photos.removeAt(i)),
                  child: const CircleAvatar(radius: 12, backgroundColor: Colors.white, child: Icon(Icons.close_rounded, size: 15, color: AppColors.destructive)),
                ),
              ),
            ]),
          if (_photos.length < _max)
            InkWell(
              onTap: _pick,
              borderRadius: BorderRadius.circular(12),
              child: Container(
                width: 76,
                height: 76,
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: AppColors.border, width: 1.5)),
                child: const Icon(Icons.add_photo_alternate_outlined, color: AppColors.primary),
              ),
            ),
        ]),
        const SizedBox(height: Gap.lg),
        TextField(
          controller: _comment,
          maxLines: 3,
          maxLength: 2000,
          decoration: InputDecoration(hintText: context.tr('اكتب تعليقاً عن تجربتك (اختياري)…', 'Write a comment (optional)…')),
        ),
        if (_error != null) ...[InlineMessage(text: _error!), const SizedBox(height: Gap.md)],
        AppButton(label: context.tr('نشر التجربة', 'Publish'), icon: Icons.send_rounded, loading: _sending, onPressed: _send),
      ]),
    );
  }
}

class _PhotoViewer extends StatelessWidget {
  const _PhotoViewer({required this.photos, required this.index});
  final List<String> photos;
  final int index;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white),
      body: PageView.builder(
        controller: PageController(initialPage: index),
        itemCount: photos.length,
        itemBuilder: (_, i) => InteractiveViewer(child: Center(child: DelniImage(photos[i], fit: BoxFit.contain))),
      ),
    );
  }
}

/* ========================================================================== */
/* Delni discount pass (QR)                                                    */
/* ========================================================================== */

/// «احصل على خصم X% ببطاقة دلّني»: hotels, restaurants and promotional ads with a discount. [kind]: hotel / restaurant / event.
class DiscountPassButton extends StatelessWidget {
  const DiscountPassButton({super.key, required this.kind, required this.id, required this.discount});
  final String kind;
  final String id;
  final int discount;

  @override
  Widget build(BuildContext context) {
    // No discount: one quiet line, so the tourist knows where the pass shows when there is one
    if (discount <= 0 || id.isEmpty) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
        child: Row(children: [
          const Icon(Icons.qr_code_2_rounded, size: 20, color: Color(0xFF94A3B8)),
          const SizedBox(width: 10),
          Expanded(
            child: Text(context.tr('لا يوجد خصم لرواد دلّني هنا حالياً', 'No Delni discount here right now'),
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF64748B))),
          ),
        ]),
      );
    }
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () async {
          final s = ApiService.currentSession;
          if (s == null || !s.isTourist) {
            await promptTouristLogin(context, reason: context.tr('سجّل الدخول بحساب سائح لتحصل على بطاقة الخصم', 'Sign in as a tourist to get the discount pass'));
            return;
          }
          if (context.mounted) showAppSheet<void>(context, builder: (_) => _PassSheet(kind: kind, id: id));
        },
        // A ticket: the offer and the button on one side, the percentage on a dashed stub
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: const LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [Color(0xFF3A2414), Color(0xFF0B1424), Color(0xFF0B3B3A)]),
            boxShadow: [BoxShadow(color: AppColors.brandOrange.withValues(alpha: 0.25), blurRadius: 18, offset: const Offset(0, 8))],
          ),
          child: IntrinsicHeight(
            child: Row(children: [
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      const Icon(Icons.auto_awesome_rounded, size: 14, color: Color(0xFFFCD34D)),
                      const SizedBox(width: 4),
                      Text(context.tr('بطاقة رواد دلّني', 'Delni pass'), style: const TextStyle(color: Color(0xFFFCD34D), fontSize: 11, fontWeight: FontWeight.w800)),
                    ]),
                    const SizedBox(height: 4),
                    Text(context.tr('خصم $discount% عند الدفع', '$discount% off at checkout'),
                        style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w900)),
                    const SizedBox(height: 2),
                    Text(context.tr('اعرض رمز QR على الموظف، صالح 48 ساعة', 'Show the QR to the staff, valid 48 hours'),
                        style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 11, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(99)),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.qr_code_2_rounded, size: 16, color: Color(0xFF0B1424)),
                        const SizedBox(width: 6),
                        Text(context.tr('اعرض بطاقتي', 'Show my pass'), style: const TextStyle(color: Color(0xFF0B1424), fontSize: 12, fontWeight: FontWeight.w900)),
                      ]),
                    ),
                  ]),
                ),
              ),
              CustomPaint(painter: _DashPainter(), child: const SizedBox(width: 2)),
              SizedBox(
                width: 86,
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Text('$discount%', style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w900, height: 1)),
                  const SizedBox(height: 4),
                  Text(context.tr('خصم', 'off'), style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 11, fontWeight: FontWeight.w700)),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// The dashed line between the ticket and its stub
class _DashPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = Colors.white.withValues(alpha: 0.3)
      ..strokeWidth = 1.5;
    for (double y = 6; y < size.height - 6; y += 8) {
      canvas.drawLine(Offset(size.width / 2, y), Offset(size.width / 2, y + 4), p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _PassSheet extends StatefulWidget {
  const _PassSheet({required this.kind, required this.id});
  final String kind;
  final String id;

  @override
  State<_PassSheet> createState() => _PassSheetState();
}

class _PassSheetState extends State<_PassSheet> {
  DiscountPass? _pass;
  String _error = '';
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    ApiService.issueDiscountPass(widget.kind, widget.id).then((r) {
      if (mounted) {
        setState(() {
          _pass = r.pass;
          _error = r.error;
        });
      }
    });
    _tick = Timer.periodic(const Duration(seconds: 30), (_) => mounted ? setState(() {}) : null);
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  String get _verifyUrl {
    final web = Uri.parse(ApiService.serverOrigin).replace(port: MediaSource.webPort, path: '').toString().replaceAll(RegExp(r'/$'), '');
    return '$web${_pass!.verifyPath}';
  }

  @override
  Widget build(BuildContext context) {
    final p = _pass;
    if (p == null) {
      return Padding(
        padding: const EdgeInsets.all(Gap.xxl),
        child: _error.isNotEmpty
            ? InlineMessage(text: _error)
            : Column(mainAxisSize: MainAxisSize.min, children: [
                const CircularProgressIndicator(),
                const SizedBox(height: 12),
                Text(context.tr('جارٍ إصدار بطاقتك…', 'Issuing your pass…'), style: AppText.bodyMuted),
              ]),
      );
    }
    final left = p.expiresAt == null ? Duration.zero : p.expiresAt!.difference(DateTime.now());
    final h = left.inHours.clamp(0, 99);
    final m = (left.inMinutes % 60).clamp(0, 59);
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Column(children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(Gap.lg),
            decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF0B1424), Color(0xFF0B4F57)], begin: Alignment.topRight, end: Alignment.bottomLeft)),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(context.tr('بطاقة رواد دلّني', 'Delni member pass'), style: const TextStyle(color: AppColors.desertSand, fontSize: 11.5, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 2),
                  Text(p.placeName, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800)),
                  Text('${p.placeKind}${p.city.isNotEmpty ? ' · ${p.city}' : ''}', style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 12)),
                ]),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(16)),
                child: Column(children: [
                  Text('${p.discount}%', style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w900)),
                  Text(context.tr('خصم', 'off'), style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 11)),
                ]),
              ),
            ]),
          ),
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(Gap.lg),
            child: Column(children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: AppColors.border)),
                child: QrImageView(data: _verifyUrl, size: 210, eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: Color(0xFF0B1424))),
              ),
              const SizedBox(height: Gap.md),
              Text(context.tr('اعرض هذا الرمز عند الاستقبال', 'Show this code at the reception'), style: AppText.h3),
              Text(context.tr('يمسحه الموظف بكاميرا الهاتف فيظهر له أنك من رواد دلّني.', 'Staff scan it to see that you are a Delni member.'),
                  style: AppText.caption, textAlign: TextAlign.center),
              const SizedBox(height: Gap.md),
              Row(children: [
                Expanded(child: _PassFact(label: context.tr('حامل البطاقة', 'Holder'), value: p.touristName)),
                const SizedBox(width: 8),
                Expanded(child: _PassFact(label: context.tr('رقم الرائد', 'Member no.'), value: p.touristRef)),
              ]),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(color: AppColors.accentSoft, borderRadius: BorderRadius.circular(14)),
                child: Row(children: [
                  const Icon(Icons.verified_user_outlined, color: AppColors.accent, size: 18),
                  const SizedBox(width: 6),
                  Text(context.tr('بطاقة صالحة', 'Valid pass'), style: const TextStyle(fontWeight: FontWeight.w800, color: AppColors.accent)),
                  const Spacer(),
                  Text(context.tr('تنتهي بعد $h س $m د', 'Expires in ${h}h ${m}m'), style: AppText.caption),
                ]),
              ),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _PassFact extends StatelessWidget {
  const _PassFact({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(14), border: Border.all(color: AppColors.border)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: AppText.caption.copyWith(fontSize: 10.5)),
          Text(value, style: AppText.label, maxLines: 1, overflow: TextOverflow.ellipsis),
        ]),
      );
}

/* ========================================================================== */
/* «ماذا تأخذ معك» and the budget calculator (trip details)                   */
/* ========================================================================== */

class TripExtrasButtons extends StatelessWidget {
  const TripExtrasButtons({super.key, required this.tripType, required this.tripId, required this.seatPrice, required this.days, required this.places});
  final String tripType; // daily / weekly
  final String tripId;
  final double seatPrice;
  final int days;
  final int places;

  @override
  Widget build(BuildContext context) {
    Widget btn(IconData icon, String label, Color color, VoidCallback onTap) => Expanded(
          child: OutlinedButton.icon(
            onPressed: onTap,
            icon: Icon(icon, size: 18, color: color),
            label: Text(label, style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: 12.5), textAlign: TextAlign.center),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(46),
              side: BorderSide(color: color.withValues(alpha: 0.45)),
              backgroundColor: color.withValues(alpha: 0.05),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              padding: const EdgeInsets.symmetric(horizontal: 8),
            ),
          ),
        );
    return Row(children: [
      btn(Icons.backpack_rounded, context.tr('ماذا تأخذ معك؟', 'What to take?'), AppColors.brandOrange,
          () => showAppSheet<void>(context, expand: true, builder: (_) => _SouvenirsSheet(tripType: tripType, tripId: tripId))),
      const SizedBox(width: 8),
      btn(Icons.calculate_outlined, context.tr('احسب مصاريفك', 'Estimate costs'), AppColors.primary,
          () => showAppSheet<void>(context, expand: true, builder: (_) => _BudgetSheet(seatPrice: seatPrice, tripDays: days, places: places))),
    ]);
  }
}

/// One thing of «ماذا تأخذ معك؟»: an admin suggestion (trip_highlights) or a souvenir of the trip's landmarks
class _TakeItem {
  final String id;
  final String category;
  final String title;
  final String description;
  final String place;
  final String photo;
  const _TakeItem(this.id, this.category, this.title, this.description, this.place, this.photo);
}

/// The categories as on the platform: label, icon and colour
const Map<String, (String, String, IconData, Color)> _takeCategories = {
  'غرض': ('احمله معك', 'Carry with you', Icons.backpack_rounded, Color(0xFF0F766E)),
  'لباس': ('لباس مناسب', 'What to wear', Icons.checkroom_rounded, Color(0xFFBE123C)),
  'أكلة': ('أكلة تتذوّقها', 'A dish to taste', Icons.restaurant_rounded, Color(0xFFC2410C)),
  'أثر': ('أثر لا تفوّته', 'Don\'t miss', Icons.account_balance_rounded, Color(0xFFB45309)),
  'تجربة': ('تجربة', 'Experience', Icons.auto_awesome_rounded, Color(0xFF0E7490)),
  'منظر': ('منظر يستحق صورة', 'A view to photograph', Icons.photo_camera_rounded, Color(0xFF0369A1)),
  'هدية': ('هدية تعود بها', 'A gift to bring back', Icons.card_giftcard_rounded, Color(0xFF6D28D9)),
};

/// The three moments of the trip the items belong to
const List<(String, String, String, String, IconData, List<String>)> _takePhases = [
  ('قبل أن تخرج', 'Before you leave', 'احمله معك', 'Pack it', Icons.backpack_rounded, ['غرض', 'لباس']),
  ('في الطريق', 'On the way', 'جرّب وشاهد', 'Taste and see', Icons.auto_awesome_rounded, ['أكلة', 'أثر', 'تجربة', 'منظر']),
  ('عند العودة', 'Coming back', 'خذه معك', 'Bring it home', Icons.shopping_bag_rounded, ['هدية']),
];

class _SouvenirsSheet extends StatefulWidget {
  const _SouvenirsSheet({required this.tripType, required this.tripId});
  final String tripType;
  final String tripId;

  @override
  State<_SouvenirsSheet> createState() => _SouvenirsSheetState();
}

class _SouvenirsSheetState extends State<_SouvenirsSheet> {
  List<_TakeItem>? _items;
  // «حقيبتي»: what the tourist already got ready, kept on the phone for this trip
  Set<String> _done = {};
  String get _bagKey => 'delni_bag_${widget.tripType}_${widget.tripId}';

  @override
  void initState() {
    super.initState();
    Future.wait([
      ApiService.fetchTripHighlights(widget.tripType, widget.tripId),
      ApiService.fetchTripSouvenirs(widget.tripType, widget.tripId),
    ]).then((r) {
      final hl = (r[0] as List<TripHighlight>?) ?? [];
      final sv = (r[1] as List<Souvenir>?) ?? [];
      if (mounted) {
        setState(() => _items = [
              for (final h in hl) _TakeItem('h${h.id}', _takeCategories.containsKey(h.category) ? h.category : 'تجربة', h.title, h.description, h.place, h.photo),
              for (final s in sv) _TakeItem('s${s.id}', 'هدية', s.name, '', s.place, s.photo),
            ]);
      }
    });
    SharedPreferences.getInstance().then((p) {
      if (mounted) setState(() => _done = (p.getStringList(_bagKey) ?? const []).toSet());
    });
  }

  Future<void> _toggle(String id) async {
    setState(() => _done.contains(id) ? _done.remove(id) : _done.add(id));
    final p = await SharedPreferences.getInstance();
    await p.setStringList(_bagKey, _done.toList());
  }

  @override
  Widget build(BuildContext context) {
    final items = _items ?? const <_TakeItem>[];
    final ready = items.where((i) => _done.contains(i.id)).length;
    return ListView(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      children: [
        SheetHeader(
          title: context.tr('ماذا تأخذ معك؟', 'What to take with you?'),
          subtitle: context.tr('ما تحمله قبل أن تخرج، وما تجرّبه في الطريق، وما تعود به', 'What to pack, what to try on the way and what to bring back'),
          icon: Icons.backpack_rounded,
          tone: Tone.orange,
        ),
        const SizedBox(height: Gap.lg),
        if (_items == null) const Center(child: Padding(padding: EdgeInsets.all(32), child: CircularProgressIndicator())),
        if (_items != null && items.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 40),
            child: Text(context.tr('لم تُضف اقتراحات لهذه الرحلة بعد.', 'No suggestions for this trip yet.'), style: AppText.bodyMuted, textAlign: TextAlign.center),
          ),
        if (items.isNotEmpty) ...[
          // My bag: how much is ready
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF0B1727), Color(0xFF134E4A)]),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Row(children: [
              Container(
                width: 40,
                height: 40,
                decoration: const BoxDecoration(color: Color(0xFFFBBF24), shape: BoxShape.circle),
                child: const Icon(Icons.luggage_rounded, color: Color(0xFF0B1727), size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(context.tr('حقيبتي', 'My bag'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 14.5)),
                  const SizedBox(height: 6),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: TweenAnimationBuilder<double>(
                      tween: Tween(end: items.isEmpty ? 0 : ready / items.length),
                      duration: const Duration(milliseconds: 450),
                      builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 6, backgroundColor: Colors.white24, color: const Color(0xFFFBBF24)),
                    ),
                  ),
                ]),
              ),
              const SizedBox(width: 12),
              Text('$ready / ${items.length}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 15)),
            ]),
          ),
          const SizedBox(height: 6),
          Text(context.tr('اضغط على أي اقتراح لتضع عليه علامة «جاهز».', 'Tap a suggestion to mark it ready.'), style: AppText.caption),
          const SizedBox(height: Gap.md),
        ],
        for (final phase in _takePhases)
          if (items.any((i) => phase.$6.contains(i.category))) ...[
            Row(children: [
              Icon(phase.$5, size: 20, color: AppColors.primary),
              const SizedBox(width: 6),
              Text(context.tr(phase.$1, phase.$2), style: AppText.h3),
              const SizedBox(width: 8),
              Text(context.tr(phase.$3, phase.$4), style: AppText.caption),
            ]),
            const SizedBox(height: 8),
            for (final it in items.where((i) => phase.$6.contains(i.category))) _takeTile(context, it),
            const SizedBox(height: Gap.md),
          ],
        if (items.isNotEmpty)
          Text(context.tr('الصور للعرض والتوصية فقط، ولا تُباع عبر المنصة.', 'Photos are recommendations only; nothing is sold here.'), style: AppText.caption),
      ],
    );
  }

  Widget _takeTile(BuildContext context, _TakeItem it) {
    final cat = _takeCategories[it.category]!;
    final done = _done.contains(it.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: done ? cat.$4.withValues(alpha: 0.08) : Colors.white,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => _toggle(it.id),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 250),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: done ? cat.$4.withValues(alpha: 0.5) : AppColors.border),
            ),
            child: Row(children: [
              SizedBox(
                width: 64,
                height: 64,
                child: it.photo.isNotEmpty
                    ? DelniImage(it.photo, borderRadius: BorderRadius.circular(14), fallbackIcon: cat.$3)
                    : Container(
                        decoration: BoxDecoration(color: cat.$4.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(14)),
                        child: Icon(cat.$3, color: cat.$4, size: 28),
                      ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: cat.$4.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(20)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(cat.$3, size: 12, color: cat.$4),
                      const SizedBox(width: 4),
                      Text(context.tr(cat.$1, cat.$2), style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: cat.$4)),
                    ]),
                  ),
                  const SizedBox(height: 4),
                  Text(it.title,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: AppColors.navy,
                        decoration: done ? TextDecoration.lineThrough : null,
                      )),
                  if (it.description.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(it.description, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.caption),
                  ],
                  if (it.place.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Row(children: [
                      const Icon(Icons.location_on_rounded, size: 12, color: AppColors.mutedText),
                      const SizedBox(width: 2),
                      Expanded(child: Text(it.place, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption)),
                    ]),
                  ],
                ]),
              ),
              const SizedBox(width: 8),
              AnimatedContainer(
                duration: const Duration(milliseconds: 250),
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: done ? cat.$4 : Colors.transparent,
                  shape: BoxShape.circle,
                  border: Border.all(color: done ? cat.$4 : AppColors.border, width: 2),
                ),
                child: done ? const Icon(Icons.check_rounded, size: 16, color: Colors.white) : null,
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _BudgetSheet extends StatefulWidget {
  const _BudgetSheet({required this.seatPrice, required this.tripDays, required this.places});
  final double seatPrice;
  final int tripDays;
  final int places;

  @override
  State<_BudgetSheet> createState() => _BudgetSheetState();
}

class _BudgetSheetState extends State<_BudgetSheet> {
  // Typical prices in Libyan dinars (the same as the platform's calculator)
  static const _hotel = {'none': ('لا أحتاج / مشمولة', 0), '3': ('3 نجوم', 180), '4': ('4 نجوم', 300), '5': ('5 نجوم', 480)};
  static const _food = {'eco': ('اقتصادي', 45), 'mid': ('متوسط', 90), 'lux': ('فاخر', 180)};
  static const _cafe = {'low': ('قليل', 10), 'mid': ('متوسط', 25), 'high': ('كثير', 50)};
  static const _shop = {'none': ('لا شيء', 0), 'low': ('هدايا بسيطة', 60), 'mid': ('متوسط', 180), 'high': ('كثير', 450)};

  final _budget = TextEditingController();
  late int _people = 2;
  late int _days = widget.tripDays < 1 ? 1 : widget.tripDays;
  late String _h = widget.tripDays > 1 ? '3' : 'none';
  String _f = 'mid', _c = 'mid', _s = 'low';
  double _factor = 1;
  bool _shown = false;

  @override
  void dispose() {
    _budget.dispose();
    super.dispose();
  }

  int _r10(num v) => (v / 10).round() * 10;

  @override
  Widget build(BuildContext context) {
    final nights = _days > 1 ? _days - 1 : 0;
    final rooms = (_people / 2).ceil();
    final lines = <(IconData, String, num)>[
      (Icons.confirmation_number_outlined, context.tr('تذاكر الرحلة', 'Trip seats'), widget.seatPrice * _people),
      (Icons.hotel_outlined, context.tr('الإقامة ($nights ليلة × $rooms غرفة)', 'Stay ($nights nights × $rooms rooms)'), _hotel[_h]!.$2 * nights * rooms),
      (Icons.restaurant_outlined, context.tr('الأكل', 'Food'), _food[_f]!.$2 * _days * _people),
      (Icons.local_cafe_outlined, context.tr('المقاهي والمشروبات', 'Cafés'), _cafe[_c]!.$2 * _days * _people),
      (Icons.shopping_bag_outlined, context.tr('الهدايا والمشتريات', 'Gifts & shopping'), _shop[_s]!.$2 * _people),
      (Icons.local_taxi_outlined, context.tr('تنقلات داخل المدن', 'Local transport'), 35 * _days),
      (Icons.account_balance_outlined, context.tr('تذاكر دخول المعالم', 'Landmark tickets'), 10 * (widget.places < 1 ? 1 : widget.places) * _people),
    ].where((l) => l.$3 > 0).toList();
    final base = lines.fold<num>(0, (a, l) => a + l.$3);
    final total = _r10(base * _factor);
    final budget = int.tryParse(_budget.text.trim()) ?? 0;

    Widget q(int n, String title, Widget child) => Padding(
          padding: const EdgeInsets.only(bottom: Gap.md),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              CircleAvatar(radius: 10, backgroundColor: AppColors.primarySoft, child: Text('$n', style: const TextStyle(fontSize: 10, color: AppColors.primary, fontWeight: FontWeight.w800))),
              const SizedBox(width: 6),
              Text(title, style: AppText.label),
            ]),
            const SizedBox(height: 6),
            child,
          ]),
        );
    Widget chips(Map<String, (String, int)> m, String sel, ValueChanged<String> on) => Wrap(spacing: 6, runSpacing: 6, children: [
          for (final e in m.entries)
            ChoiceChip(
              label: Text(e.value.$1),
              selected: sel == e.key,
              onSelected: (_) => setState(() => on(e.key)),
              selectedColor: AppColors.primary,
              labelStyle: TextStyle(color: sel == e.key ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700, fontSize: 12),
            ),
        ]);
    Widget counter(int v, int min, int max, ValueChanged<int> on) => Row(mainAxisSize: MainAxisSize.min, children: [
          IconButton.filledTonal(onPressed: v > min ? () => setState(() => on(v - 1)) : null, icon: const Icon(Icons.remove)),
          SizedBox(width: 34, child: Text('$v', textAlign: TextAlign.center, style: AppText.h2)),
          IconButton.filledTonal(onPressed: v < max ? () => setState(() => on(v + 1)) : null, icon: const Icon(Icons.add)),
        ]);

    return ListView(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      children: [
        SheetHeader(title: context.tr('كم تحتاج أن تأخذ معك؟', 'How much should you carry?'), subtitle: context.tr('أسئلة قصيرة وتقدير للمصاريف', 'A few questions and an estimate'), icon: Icons.calculate_outlined),
        const SizedBox(height: Gap.lg),
        q(1, context.tr('ميزانيتك (اختياري)', 'Your budget (optional)'), TextField(
          controller: _budget,
          keyboardType: TextInputType.number,
          onChanged: (_) => setState(() {}),
          decoration: InputDecoration(hintText: context.tr('مثال: 1500', 'e.g. 1500'), suffixText: context.tr('د.ل', 'LYD')),
        )),
        Row(children: [
          Expanded(child: q(2, context.tr('عدد المسافرين', 'Travellers'), counter(_people, 1, 20, (v) => _people = v))),
          Expanded(child: q(3, context.tr('عدد الأيام', 'Days'), counter(_days, 1, 30, (v) => _days = v))),
        ]),
        q(4, context.tr('نوع الفندق', 'Hotel'), chips(_hotel, _h, (v) => _h = v)),
        q(5, context.tr('مستوى الأكل', 'Food'), chips(_food, _f, (v) => _f = v)),
        q(6, context.tr('المقاهي والمشروبات', 'Cafés'), chips(_cafe, _c, (v) => _c = v)),
        q(7, context.tr('الهدايا والمشتريات', 'Gifts & shopping'), chips(_shop, _s, (v) => _s = v)),
        if (!_shown)
          AppButton(label: context.tr('احسب التكلفة', 'Calculate'), icon: Icons.calculate_rounded, onPressed: () => setState(() {
            _shown = true;
            _factor = 1;
          }))
        else
          Container(
            padding: const EdgeInsets.all(Gap.lg),
            decoration: BoxDecoration(color: AppColors.primarySoft.withValues(alpha: 0.5), borderRadius: BorderRadius.circular(20), border: Border.all(color: AppColors.primary.withValues(alpha: 0.25))),
            child: Column(children: [
              Text(context.tr('خذ معك تقريباً', 'Carry about'), style: AppText.caption),
              Text('$total ${context.tr('د.ل', 'LYD')}', style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w900, color: AppColors.primary)),
              Text(context.tr('بين ${_r10(total * 0.9)} و${_r10(total * 1.15)} د.ل', 'Between ${_r10(total * 0.9)} and ${_r10(total * 1.15)} LYD'), style: AppText.caption),
              if (budget > 0) ...[
                const SizedBox(height: 8),
                InlineMessage(
                  tone: budget >= total ? Tone.success : Tone.warning,
                  text: budget >= total
                      ? context.tr('ميزانيتك تكفي، ويبقى معك نحو ${budget - total} د.ل', 'Your budget is enough (≈${budget - total} LYD left)')
                      : context.tr('ميزانيتك أقل من التقدير بنحو ${total - budget} د.ل، جرّب خيارات أوفر', 'About ${total - budget} LYD short; try cheaper options'),
                ),
              ],
              const SizedBox(height: 8),
              for (final l in lines)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 3),
                  child: Row(children: [
                    Icon(l.$1, size: 16, color: AppColors.primary),
                    const SizedBox(width: 6),
                    Expanded(child: Text(l.$2, style: AppText.caption)),
                    Text('${(l.$3 * _factor).round()} ${context.tr('د.ل', 'LYD')}', style: AppText.label),
                  ]),
                ),
              const SizedBox(height: 10),
              Row(children: [
                Expanded(child: AppButton(label: context.tr('نقّصلي العيار', 'Lower it'), icon: Icons.remove, variant: ButtonVariant.secondary, height: 44,
                    onPressed: () => setState(() => _factor = (_factor - 0.1).clamp(0.5, 2.0)))),
                const SizedBox(width: 8),
                Expanded(child: AppButton(label: context.tr('زيدلي العيار', 'Raise it'), icon: Icons.add, height: 44,
                    onPressed: () => setState(() => _factor = (_factor + 0.1).clamp(0.5, 2.0)))),
              ]),
              const SizedBox(height: 10),
              Text(
                context.tr('هذه حسبة تقديرية حسب الأسعار المعتادة في ليبيا، وقد تزيد أو تنقص حسب اختياراتك والموسم. خذ معك مبلغاً احتياطياً.',
                    'An estimate from typical prices in Libya; it can go up or down. Carry some extra.'),
                style: AppText.caption,
                textAlign: TextAlign.center,
              ),
            ]),
          ),
      ],
    );
  }
}

/* ========================================================================== */
/* Caution before booking for tourists aged 70 to 80                          */
/* ========================================================================== */

/// The signed-in tourist's age when it is 70 or more, else null.
int? seniorTouristAge() {
  final s = ApiService.currentSession;
  if (s == null || !s.isTourist) return null;
  final birth = DateTime.tryParse(s.birthDate);
  if (birth == null) return null;
  final age = ageOn(birth);
  return age >= 70 ? age : null;
}

List<(IconData, String, String)> tripDemands(String text, int days) {
  final out = <(IconData, String, String)>[];
  if (days > 1) out.add((Icons.date_range_rounded, 'رحلة لعدة أيام ($days أيام)', 'مبيت وتنقل متواصل لأكثر من يوم، وهي أكثر إرهاقاً من الرحلات اليومية.'));
  if (RegExp('جبل|جبال|صعود|تسلق|قمة|هضبة|نفوسة|أكاكوس|كهف|مغارة').hasMatch(text)) {
    out.add((Icons.terrain_rounded, 'صعود ومرتفعات', 'صعود في مناطق جبلية أو مرتفعة، وبعض الممرات غير ممهّدة.'));
  }
  if (RegExp('صحراء|صحراوي|كثبان|رمال|سفاري|أوباري|غات|بحيرات').hasMatch(text)) {
    out.add((Icons.wb_sunny_outlined, 'أجواء صحراوية', 'حرارة مرتفعة نهاراً وبرودة ليلاً، مع طرق رملية وسيارات دفع رباعي.'));
  }
  if (RegExp('مشي|سيراً|المدينة القديمة|أطلال|مدرج|آثار').hasMatch(text)) {
    out.add((Icons.directions_walk_rounded, 'مشي لمسافات', 'المشي بين المواقع الأثرية والأزقة، وبعض الأرضيات حجرية وغير مستوية.'));
  }
  if (RegExp('بحر|شاطئ|سباحة|قارب|غوص|جزيرة').hasMatch(text)) {
    out.add((Icons.waves_rounded, 'أنشطة مائية', 'قد تشمل ركوب قارب أو أنشطة قرب الماء؛ يُنصح بالحذر.'));
  }
  if (out.isEmpty) out.add((Icons.directions_walk_rounded, 'تنقل ونشاط خلال اليوم', 'ساعات من التنقل بالحافلة والتوقف عند المواقع، مع بعض المشي.'));
  return out;
}

class SeniorCautionCard extends StatelessWidget {
  const SeniorCautionCard({super.key, required this.age, required this.text, required this.days, required this.accepted, required this.onChanged});
  final int age;
  final String text;
  final int days;
  final bool accepted;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(Gap.md),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFFCD34D)),
        gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFFFFBEB), Colors.white]),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const IconBubble(icon: Icons.favorite_outline_rounded, tone: Tone.warning, size: 40),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('سلامتك تهمّنا قبل كل شيء', style: TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF78350F))),
              Text('نرحّب بك في رحلتنا. ولأن عمرك $age سنة، نودّ أن تعرف طبيعة هذه الرحلة قبل الحجز:', style: AppText.caption.copyWith(color: const Color(0xFF92400E))),
            ]),
          ),
        ]),
        const SizedBox(height: 10),
        for (final d in tripDemands(text, days))
          Container(
            margin: const EdgeInsets.only(bottom: 6),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFFEF3C7))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Icon(d.$1, size: 18, color: const Color(0xFFB45309)),
              const SizedBox(width: 8),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(d.$2, style: AppText.label), Text(d.$3, style: AppText.caption)])),
            ]),
          ),
        Text('ننصح باستشارة طبيبك، واصطحاب أدويتك ومرافق إن أمكن. سيكون المرشد على علم ويساعدك طوال الرحلة.', style: AppText.caption),
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          controlAffinity: ListTileControlAffinity.leading,
          value: accepted,
          onChanged: (v) => onChanged(v ?? false),
          title: Text('قرأت التنبيه، وأؤكد أن حالتي الصحية تسمح بالمشاركة في هذه الرحلة.', style: AppText.label.copyWith(fontSize: 12.5)),
        ),
      ]),
    );
  }
}
