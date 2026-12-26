import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/motion.dart';
import '../../widgets/slideshow.dart';

/// Photo header of every details page (trip, landmark, hotel, restaurant, mall, beach, craft, event).
///  * the photos move on by themselves in one direction (a loop, never rewinding), with a slow zoom and a parallax drift;
///    a finger on the photo pauses them, and the phone's "reduce motion" setting keeps them still;
///  * a strip of thumbnails at the bottom shows where you are and jumps to any photo; a tap on the photo opens it full screen;
///  * the page below starts in a white sheet with round corners over the photo's edge; once scrolled up, the name shows in the bar.
class DetailHeader extends StatefulWidget {
  final List<String> photos;
  final String title;
  final IconData fallbackIcon;
  /// Shown at the end of the bar (the favourites heart).
  final Widget? action;
  /// Colour of the sheet edge under the photo (the colour the page starts with).
  final Color sheetColor;

  const DetailHeader({
    super.key,
    required this.photos,
    required this.title,
    this.fallbackIcon = Icons.landscape_rounded,
    this.action,
    this.sheetColor = Colors.white,
  });

  @override
  State<DetailHeader> createState() => _DetailHeaderState();
}

class _DetailHeaderState extends State<DetailHeader> with SingleTickerProviderStateMixin {
  static const _expanded = 350.0;
  static const _sheet = 26.0;

  late final List<String> _photos = widget.photos.where((p) => p.trim().isNotEmpty).toSet().toList();
  int get _n => _photos.isEmpty ? 1 : _photos.length;
  bool get _many => _photos.length > 1;

  // A long virtual strip so the photos always move forward: page k shows photo k % n
  late final PageController _pages = PageController(initialPage: _many ? _n * 400 : 0);
  late int _raw = _many ? _n * 400 : 0;
  int get _page => _raw % _n;

  late final AnimationController _story = AnimationController(vsync: this, duration: const Duration(milliseconds: 5200))
    ..addStatusListener((s) {
      if (s == AnimationStatus.completed && mounted && _many && _pages.hasClients) {
        _pages.animateToPage(_raw + 1, duration: const Duration(milliseconds: 900), curve: Curves.easeInOutCubic);
      }
    });

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _run();
  }

  void _run() {
    if (!_many || MediaQuery.maybeDisableAnimationsOf(context) == true) {
      _story.stop();
      return;
    }
    if (!_story.isAnimating) _story.forward(from: _story.value >= 1 ? 0 : _story.value);
  }

  @override
  void dispose() {
    _story.dispose();
    _pages.dispose();
    super.dispose();
  }

  void _onPage(int i) {
    setState(() => _raw = i);
    _story.value = 0;
    _run();
  }

  void _goTo(int photo) {
    if (!_pages.hasClients || photo == _page) return;
    final target = _raw - _page + photo;
    _pages.animateToPage(target, duration: const Duration(milliseconds: 600), curve: Curves.easeOutCubic);
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    final minH = top + kToolbarHeight + _sheet;
    return SliverAppBar(
      pinned: true,
      stretch: true, // pulling down past the top enlarges the photo
      expandedHeight: _expanded,
      backgroundColor: AppColors.primary,
      foregroundColor: Colors.white,
      automaticallyImplyLeading: false,
      leading: Padding(
        padding: const EdgeInsetsDirectional.only(start: 10),
        child: Center(
          child: _GlassButton(
            icon: Icons.arrow_back_rounded,
            tooltip: context.tr('رجوع', 'Back'),
            onTap: () => Navigator.of(context).maybePop(),
          ),
        ),
      ),
      leadingWidth: 60,
      actions: [
        if (widget.action != null) Padding(padding: const EdgeInsetsDirectional.only(end: 10), child: Center(child: widget.action)),
      ],
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(_sheet),
        child: Container(
          height: _sheet,
          decoration: BoxDecoration(
            color: widget.sheetColor,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
          ),
          alignment: Alignment.topCenter,
          padding: const EdgeInsets.only(top: 8),
          child: Container(width: 38, height: 4, decoration: BoxDecoration(color: AppColors.border, borderRadius: BorderRadius.circular(4))),
        ),
      ),
      flexibleSpace: LayoutBuilder(
        builder: (context, box) {
          // 1 when fully open, 0 when collapsed to the bar
          final t = ((box.maxHeight - minH) / (_expanded + top - minH)).clamp(0.0, 1.0);
          return Stack(
            fit: StackFit.expand,
            children: [
              FlexibleSpaceBar(
                stretchModes: const [StretchMode.zoomBackground],
                collapseMode: CollapseMode.parallax,
                background: Stack(
                  fit: StackFit.expand,
                  children: [
                    _photosView(context),
                    const IgnorePointer(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            stops: [0, 0.28, 0.62, 1],
                            colors: [Color(0x73000000), Colors.transparent, Colors.transparent, Color(0x8C000000)],
                          ),
                        ),
                      ),
                    ),
                    if (_many)
                      PositionedDirectional(
                        start: 0,
                        end: 0,
                        bottom: _sheet + 14,
                        child: Opacity(opacity: t, child: Center(child: _thumbs(context))),
                      ),
                  ],
                ),
              ),
              // the name in the bar once the photo is scrolled away
              PositionedDirectional(
                top: top,
                start: 64,
                end: 64,
                height: kToolbarHeight,
                child: IgnorePointer(
                  child: Opacity(
                    opacity: (1 - t * 3).clamp(0.0, 1.0),
                    child: Center(
                      child: Text(widget.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white, fontSize: 15.5, fontWeight: FontWeight.w800)),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _photosView(BuildContext context) {
    if (_photos.isEmpty) return DelniImage('', fallbackIcon: widget.fallbackIcon);
    return Listener(
      onPointerDown: (_) => _story.stop(),
      onPointerUp: (_) => _run(),
      onPointerCancel: (_) => _run(),
      child: GestureDetector(
        onTap: () => openPhotoViewer(context, _photos, initial: _page),
        child: PageView.builder(
          controller: _pages,
          itemCount: _many ? null : 1,
          onPageChanged: _onPage,
          itemBuilder: (context, i) {
            final photo = _photos[i % _n];
            return AnimatedBuilder(
              animation: Listenable.merge([_pages, _story]),
              builder: (context, child) {
                var delta = 0.0;
                if (_pages.hasClients && _pages.position.haveDimensions) delta = (_pages.page ?? i.toDouble()) - i;
                final w = MediaQuery.sizeOf(context).width;
                final dir = Directionality.of(context) == TextDirection.rtl ? -1.0 : 1.0;
                final zoom = i == _raw ? _story.value : 0.0;
                return ClipRect(
                  child: Transform.translate(
                    // the photo moves slower than the page: depth while it slides
                    offset: Offset(delta * w * 0.45 * dir, 0),
                    child: Transform.scale(scale: 1.04 + 0.07 * zoom, child: child),
                  ),
                );
              },
              child: DelniImage(photo, fallbackIcon: widget.fallbackIcon),
            );
          },
        ),
      ),
    );
  }

  Widget _thumbs(BuildContext context) {
    const maxShown = 5;
    final extra = _photos.length - maxShown;
    final shown = extra > 0 ? maxShown : _photos.length;
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
        child: Container(
          padding: const EdgeInsets.all(5),
          decoration: BoxDecoration(
            color: Colors.black.withValues(alpha: 0.22),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: Colors.white.withValues(alpha: 0.18)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < shown; i++) ...[
                if (i > 0) const SizedBox(width: 5),
                _thumb(context, i, more: extra > 0 && i == shown - 1 ? extra + 1 : 0),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _thumb(BuildContext context, int i, {int more = 0}) {
    final on = more == 0 ? _page == i : _page >= i;
    return Semantics(
      button: true,
      selected: on,
      label: context.tr('الصورة ${i + 1}', 'Photo ${i + 1}'),
      child: GestureDetector(
        onTap: () => more > 0 ? openPhotoViewer(context, _photos, initial: i) : _goTo(i),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 320),
          curve: Curves.easeOutCubic,
          width: on ? 54 : 38,
          height: 38,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: on ? Colors.white : Colors.white.withValues(alpha: 0.25), width: on ? 2.2 : 1),
            boxShadow: on ? const [BoxShadow(color: Color(0x55000000), blurRadius: 10, offset: Offset(0, 4))] : null,
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Stack(fit: StackFit.expand, children: [
              AnimatedOpacity(
                duration: const Duration(milliseconds: 320),
                opacity: on ? 1 : 0.65,
                child: DelniImage(_photos[i], fallbackIcon: widget.fallbackIcon),
              ),
              if (more > 0)
                Container(
                  color: Colors.black.withValues(alpha: 0.5),
                  alignment: Alignment.center,
                  child: Text('+$more', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// A round frosted-glass button for the photo header (back, share…).
class _GlassButton extends StatelessWidget {
  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;
  const _GlassButton({required this.icon, required this.tooltip, required this.onTap});

  @override
  Widget build(BuildContext context) => Tooltip(
        message: tooltip,
        child: Pressable(
          scale: 0.9,
          child: ClipOval(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
              child: Material(
                color: Colors.black.withValues(alpha: 0.22),
                shape: CircleBorder(side: BorderSide(color: Colors.white.withValues(alpha: 0.25))),
                child: InkWell(
                  onTap: onTap,
                  customBorder: const CircleBorder(),
                  child: SizedBox(width: 42, height: 42, child: Icon(icon, color: Colors.white, size: 21)),
                ),
              ),
            ),
          ),
        ),
      );
}

class DetailSection extends StatelessWidget {
  final String title;
  final String? subtitle;

  const DetailSection({super.key, required this.title, this.subtitle});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: Gap.xl, bottom: Gap.md),
      child: Row(
        children: [
          Container(width: 4, height: 20, decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(4))),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppText.h3.copyWith(fontSize: 16)),
                if (subtitle != null) Text(subtitle!, style: AppText.caption.copyWith(fontSize: 11.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class ExpandableText extends StatefulWidget {
  final String text;
  const ExpandableText(this.text, {super.key});

  @override
  State<ExpandableText> createState() => _ExpandableTextState();
}

class _ExpandableTextState extends State<ExpandableText> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final long = widget.text.length > 220;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AnimatedSize(
          duration: const Duration(milliseconds: 250),
          alignment: Alignment.topCenter,
          child: Text(
            widget.text,
            maxLines: _open || !long ? null : 4,
            overflow: _open || !long ? null : TextOverflow.ellipsis,
            style: AppText.body.copyWith(color: const Color(0xFF334155)),
          ),
        ),
        if (long)
          TextButton(
            style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 34)),
            onPressed: () => setState(() => _open = !_open),
            child: Text(_open ? context.tr('عرض أقل', 'Show less') : context.tr('اقرأ المزيد', 'Read more')),
          ),
      ],
    );
  }
}

/// Vertical itinerary like the platform's: a summary (stops, time range), the first two stops,
/// and the rest on demand. Weekly / private steps are grouped by day number.
class Timeline extends StatefulWidget {
  final List<ItineraryStep> steps;
  final bool collapsible;

  const Timeline({super.key, required this.steps, this.collapsible = true});

  @override
  State<Timeline> createState() => _TimelineState();
}

class _TimelineState extends State<Timeline> {
  bool _all = false;

  static String _hhmm(String t) => t.length > 5 ? t.substring(0, 5) : t;

  @override
  Widget build(BuildContext context) {
    final steps = widget.steps;
    final folded = widget.collapsible && !_all && steps.length > 2;
    final shown = folded ? steps.take(2).toList() : steps;
    final timed = steps.where((s) => s.dayNumber == 0 && s.time.isNotEmpty).toList();

    final widgets = <Widget>[
      Wrap(
        spacing: 8,
        runSpacing: 6,
        children: [
          StatusBadge(label: context.tr('${steps.length} محطات', '${steps.length} stops'), tone: Tone.primary, icon: Icons.place_rounded, dense: true),
          if (timed.length > 1 && _hhmm(timed.first.time) != _hhmm(timed.last.time))
            StatusBadge(
              label: '${_hhmm(timed.first.time)} ← ${_hhmm(timed.last.time)}',
              tone: Tone.orange,
              icon: Icons.schedule_rounded,
              dense: true,
            ),
        ],
      ),
      const SizedBox(height: 14),
    ];
    int? lastDay;
    for (var i = 0; i < shown.length; i++) {
      final s = shown[i];
      if (s.dayNumber > 0 && s.dayNumber != lastDay) {
        lastDay = s.dayNumber;
        widgets.add(Padding(
          padding: EdgeInsets.only(top: i == 0 ? 0 : 4, bottom: 8),
          child: StatusBadge(label: context.tr('اليوم ${s.dayNumber}', 'Day ${s.dayNumber}'), tone: Tone.orange, dense: true),
        ));
      }
      final last = i == shown.length - 1;
      final time = s.dayNumber > 0 ? '' : s.time;
      widgets.add(IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              width: 32,
              child: Column(
                children: [
                  Container(
                    width: 30,
                    height: 30,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white,
                      border: Border.all(color: AppColors.accent, width: 2),
                    ),
                    child: Text('${steps.indexOf(s) + 1}',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: AppColors.primary)),
                  ),
                  if (!last)
                    Expanded(
                      child: Container(
                        width: 2,
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [AppColors.accent, AppColors.brandOrange],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Container(
                margin: EdgeInsets.only(bottom: last ? 0 : 10),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.background,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: Text(s.title, style: AppText.label.copyWith(fontSize: 14))),
                        if (time.isNotEmpty)
                          Container(
                            margin: const EdgeInsetsDirectional.only(start: 8),
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
                            decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(20)),
                            child: Text(_hhmm(time),
                                textDirection: TextDirection.ltr,
                                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Colors.white)),
                          ),
                      ],
                    ),
                    if (s.description.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(s.description, style: AppText.bodyMuted.copyWith(fontSize: 12.5)),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ));
    }
    if (widget.collapsible && steps.length > 2) {
      widgets.add(Padding(
        padding: const EdgeInsets.only(top: 12),
        child: SizedBox(
          width: double.infinity,
          child: TextButton.icon(
            style: TextButton.styleFrom(
              backgroundColor: AppColors.primarySoft,
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: () => setState(() => _all = !_all),
            icon: Icon(_all ? Icons.expand_less_rounded : Icons.expand_more_rounded),
            label: Text(_all
                ? context.tr('إخفاء المحطات', 'Show fewer stops')
                : context.tr('عرض كل المحطات (${steps.length - 2} أخرى)', 'Show all stops (${steps.length - 2} more)')),
          ),
        ),
      ));
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: widgets);
  }
}

/// Bottom bar with the price and the main action.
class BookingBar extends StatelessWidget {
  final double price;

  /// Price before a running offer (shown struck through), 0 when there is no offer.
  final double oldPrice;
  final String unit;
  final String label;
  final VoidCallback? onPressed;
  final IconData icon;

  const BookingBar({
    super.key,
    required this.price,
    this.oldPrice = 0,
    required this.unit,
    required this.label,
    required this.onPressed,
    this.icon = Icons.event_seat_rounded,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 12 + MediaQuery.of(context).padding.bottom),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppColors.border)),
        boxShadow: [BoxShadow(color: Color(0x14000000), blurRadius: 20, offset: Offset(0, -4))],
      ),
      child: Row(
        children: [
          if (price > 0)
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(context.tr('السعر', 'Price'), style: AppText.caption.copyWith(fontSize: 11.5)),
                  Text.rich(TextSpan(children: [
                    if (oldPrice > price)
                      TextSpan(
                        text: '${context.money(oldPrice)}  ',
                        style: AppText.caption.copyWith(decoration: TextDecoration.lineThrough, fontSize: 12),
                      ),
                    TextSpan(text: context.money(price), style: AppText.price.copyWith(fontSize: 20)),
                    TextSpan(text: ' $unit', style: AppText.caption),
                  ])),
                ],
              ),
            ),
          Expanded(
            flex: price > 0 ? 1 : 2,
            child: AppButton(label: label, icon: icon, onPressed: onPressed),
          ),
        ],
      ),
    );
  }
}
