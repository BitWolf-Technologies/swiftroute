import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'core/providers.dart';
import 'screens/welcome.dart';
import 'screens/home.dart';
import 'screens/create.dart';
import 'screens/detail.dart';
import 'screens/profile.dart';

void main() => runApp(const ProviderScope(child: SwiftRouteApp()));
final router = GoRouter(
  routes: [
    GoRoute(path: '/', builder: (context, state) => const SessionGate()),
    GoRoute(
      path: '/create',
      builder: (context, state) => const CreateDeliveryScreen(),
    ),
    GoRoute(
      path: '/delivery/:id',
      builder: (context, state) =>
          DeliveryScreen(id: state.pathParameters['id']!),
    ),
  ],
);

class SwiftRouteApp extends ConsumerWidget {
  const SwiftRouteApp({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ThemeData theme(Brightness brightness) => ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme:
          ColorScheme.fromSeed(
            seedColor: const Color(0xffea580c),
            brightness: brightness,
          ).copyWith(
            primary: const Color(0xffea580c),
            onPrimary: const Color(0xff2b0e05),
            secondary: brightness == Brightness.light
                ? const Color(0xff431407)
                : const Color(0xfffdba74),
            onSecondary: brightness == Brightness.light
                ? const Color(0xfffff7ed)
                : const Color(0xff431407),
            primaryContainer: brightness == Brightness.light
                ? const Color(0xffffedd5)
                : const Color(0xff4b2616),
            onPrimaryContainer: brightness == Brightness.light
                ? const Color(0xff431407)
                : const Color(0xfffdba74),
            secondaryContainer: brightness == Brightness.light
                ? const Color(0xfffdba74)
                : const Color(0xff4b2616),
            onSecondaryContainer: brightness == Brightness.light
                ? const Color(0xff431407)
                : const Color(0xffffedd5),
            tertiary: const Color(0xfffdba74),
            onTertiary: const Color(0xff431407),
            surface: brightness == Brightness.light
                ? const Color(0xfffffbf5)
                : const Color(0xff281d18),
            surfaceContainer: brightness == Brightness.light
                ? const Color(0xffffedd5)
                : const Color(0xff31231c),
            onSurface: brightness == Brightness.light
                ? const Color(0xff1f2937)
                : const Color(0xfffff7ed),
            onSurfaceVariant: brightness == Brightness.light
                ? const Color(0xff78675d)
                : const Color(0xffc3ada0),
            outline: const Color(0xff9b7b68),
            outlineVariant: brightness == Brightness.light
                ? const Color(0xffefdfd2)
                : const Color(0xff4a362c),
          ),
      scaffoldBackgroundColor: brightness == Brightness.light
          ? const Color(0xfffff7ed)
          : const Color(0xff1c1512),
      appBarTheme: const AppBarTheme(centerTitle: false),
      inputDecorationTheme: const InputDecorationTheme(
        border: OutlineInputBorder(),
        contentPadding: EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 15),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: brightness == Brightness.light
              ? const Color(0xff9a3412)
              : const Color(0xfffdba74),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: brightness == Brightness.light
              ? const Color(0xff9a3412)
              : const Color(0xfffdba74),
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
    return MaterialApp.router(
      title: 'SwiftRoute',
      debugShowCheckedModeBanner: false,
      theme: theme(Brightness.light),
      darkTheme: theme(Brightness.dark),
      themeMode: ref.watch(themeProvider),
      routerConfig: router,
      builder: (context, child) {
        // The official bridge supports dependencies still using bundled Material widgets.
        // ignore: deprecated_member_use
        return MaterialUiCompatibilityBridge(child: child!);
      },
    );
  }
}

class SessionGate extends ConsumerStatefulWidget {
  const SessionGate({super.key});
  @override
  ConsumerState<SessionGate> createState() => _SessionGateState();
}

class _SessionGateState extends ConsumerState<SessionGate> {
  int index = 0;
  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    return session.when(
      loading: () =>
          const Scaffold(body: Center(child: CircularProgressIndicator())),
      error: (e, s) => const WelcomeScreen(),
      data: (user) {
        if (user == null) {
          return const WelcomeScreen();
        }
        final connected = ref.watch(connectionProvider);
        return Scaffold(
          appBar: AppBar(
            title: const Row(
              children: [
                Icon(Icons.near_me, color: Color(0xffea580c)),
                SizedBox(width: 8),
                Text(
                  'swiftroute',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    letterSpacing: -1,
                  ),
                ),
              ],
            ),
            actions: [
              Tooltip(
                message: connected ? 'Connected' : 'Reconnecting',
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Icon(
                    Icons.circle,
                    size: 9,
                    color: connected ? const Color(0xff22a878) : Colors.orange,
                  ),
                ),
              ),
            ],
          ),
          body: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: [
                const HomeScreen(),
                const HistoryScreen(),
                const NotificationsScreen(),
                const ProfileScreen(),
              ][index],
            ),
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: (value) => setState(() => index = value),
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.home_outlined),
                selectedIcon: Icon(Icons.home),
                label: 'Home',
              ),
              NavigationDestination(
                icon: Icon(Icons.inventory_2_outlined),
                label: 'Deliveries',
              ),
              NavigationDestination(
                icon: Icon(Icons.notifications_outlined),
                label: 'Updates',
              ),
              NavigationDestination(
                icon: Icon(Icons.person_outline),
                label: 'Profile',
              ),
            ],
          ),
        );
      },
    );
  }
}
