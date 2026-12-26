import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../widgets/motion.dart';
import 'account_tab.dart';
import 'bookings_tab.dart';
import 'explore_tab.dart';
import 'home_tab.dart';
import 'offer_ads_host.dart';

/// Tourist (and visitor) area: Home, Explore, My bookings, Account.
class TouristShell extends StatefulWidget {
  const TouristShell({super.key});

  @override
  State<TouristShell> createState() => _TouristShellState();
}

class _TouristShellState extends State<TouristShell> {
  @override
  void initState() {
    super.initState();
    final catalog = AppScope.read(context).catalog;
    if (!catalog.loaded && !catalog.loading) catalog.load();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return ValueListenableBuilder<int>(
      valueListenable: state.touristTab,
      builder: (context, tab, _) => PopScope(
        canPop: tab == 0,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop) state.touristTab.value = 0;
        },
        child: Scaffold(
          body: Stack(
            children: [
              FadeIndexedStack(
                index: tab,
                children: const [HomeTab(), ExploreTab(), BookingsTab(), AccountTab()],
              ),
              // Offers and discounts of the screen in view, one calm card at a time
              // A small card in the corner, so it does not cover the screen
              PositionedDirectional(end: 10, bottom: 10, width: (MediaQuery.sizeOf(context).width * 0.52).clamp(190.0, 250.0), child: const ShellOfferAds()),
            ],
          ),
          bottomNavigationBar: DelniNavBar(
            index: tab,
            onTap: (i) => state.touristTab.value = i,
            items: [
              DelniNavItem(icon: Icons.home_outlined, selectedIcon: Icons.home_rounded, label: context.tr('الرئيسية', 'Home')),
              DelniNavItem(icon: Icons.explore_outlined, selectedIcon: Icons.explore_rounded, label: context.tr('استكشف', 'Explore')),
              DelniNavItem(
                  icon: Icons.confirmation_number_outlined, selectedIcon: Icons.confirmation_number_rounded, label: context.tr('حجوزاتي', 'Bookings')),
              DelniNavItem(icon: Icons.person_outline_rounded, selectedIcon: Icons.person_rounded, label: context.tr('حسابي', 'Account')),
            ],
          ),
        ),
      ),
    );
  }
}

/// Opens the Explore tab on one of its sections (0 trips, 1 landmarks, 2 hotels, 3 restaurants, 4 malls, 5 guides).
void openExplore(BuildContext context, int section) {
  final state = AppScope.read(context);
  state.exploreSection.value = section;
  state.touristTab.value = 1;
}
