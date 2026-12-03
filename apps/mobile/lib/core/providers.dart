import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';

final apiProvider = Provider<SwiftApi>((ref) {
  final api = SwiftApi();
  ref.onDispose(() {
    api.disconnect();
    api.dio.close(force: true);
  });
  return api;
});
final revisionProvider = StateProvider<int>((ref) => 0);
final connectionProvider = StateProvider<bool>((ref) => false);
final sessionProvider =
    StateNotifierProvider<SessionController, AsyncValue<Map<String, dynamic>?>>(
      (ref) => SessionController(ref),
    );

class SessionController
    extends StateNotifier<AsyncValue<Map<String, dynamic>?>> {
  SessionController(this.ref) : super(const AsyncLoading()) {
    restore();
  }
  final Ref ref;
  SwiftApi get api => ref.read(apiProvider);
  Future<void> restore() async {
    final client = api;
    try {
      await client.restore();
      if (!mounted) return;
      if (client.token == null) {
        state = const AsyncData(null);
        return;
      }
      final data = await client.get('/auth/me');
      if (!mounted) return;
      state = AsyncData(Map<String, dynamic>.from(data['user'] as Map));
      connect();
    } catch (_) {
      if (!mounted) return;
      await client.setToken(null);
      if (mounted) state = const AsyncData(null);
    }
  }

  void connect() => api.connect(
    () {
      if (mounted) ref.read(revisionProvider.notifier).state++;
    },
    (value) {
      if (mounted) ref.read(connectionProvider.notifier).state = value;
    },
  );
  Future<void> authenticate(String path, Map<String, dynamic> data) async {
    final client = api;
    final result = await client.post(path, data);
    await client.setToken(result['token'] as String);
    if (!mounted) return;
    state = AsyncData(Map<String, dynamic>.from(result['user'] as Map));
    ref.read(revisionProvider.notifier).state++;
    connect();
  }

  Future<void> start(String role) => authenticate('/demo', {'role': role});
  Future<void> switchRole(String role) =>
      authenticate('/demo/switch', {'role': role});
  Future<void> login(Map<String, dynamic> body) =>
      authenticate('/auth/login', body);
  Future<void> reset() => authenticate('/demo/reset', {
    'confirmation': 'RESET',
    'role': state.valueOrNull?['role'] == 'driver' ? 'driver' : 'customer',
  });
  Future<void> logout() async {
    final client = api;
    await client.post('/auth/logout');
    client.disconnect();
    await client.setToken(null);
    if (!mounted) return;
    ref.read(connectionProvider.notifier).state = false;
    state = const AsyncData(null);
  }

  Future<void> profile(String name) async {
    final data = await api.patch('/profile', {'name': name});
    if (!mounted) return;
    state = AsyncData(Map<String, dynamic>.from(data['user'] as Map));
  }
}

final deliveriesProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, query) async {
      ref.watch(revisionProvider);
      ref.watch(sessionProvider);
      return Map<String, dynamic>.from(
        await ref.read(apiProvider).get('/deliveries?$query') as Map,
      );
    });
final detailProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, id) async {
      ref.watch(revisionProvider);
      ref.watch(sessionProvider);
      return Map<String, dynamic>.from(
        await ref.read(apiProvider).get('/deliveries/$id') as Map,
      );
    });
final notificationsProvider = FutureProvider.autoDispose<Map<String, dynamic>>((
  ref,
) async {
  ref.watch(revisionProvider);
  ref.watch(sessionProvider);
  return Map<String, dynamic>.from(
    await ref.read(apiProvider).get('/notifications') as Map,
  );
});
final ownDriverProvider = FutureProvider.autoDispose<Map<String, dynamic>?>((
  ref,
) async {
  ref.watch(revisionProvider);
  ref.watch(sessionProvider);
  final data = await ref.read(apiProvider).get('/drivers?limit=1');
  final items = data['items'] as List;
  return items.isEmpty ? null : Map<String, dynamic>.from(items.first as Map);
});

final themeProvider = StateNotifierProvider<ThemeController, ThemeMode>(
  (ref) => ThemeController(),
);

class ThemeController extends StateNotifier<ThemeMode> {
  ThemeController() : super(ThemeMode.light) {
    load();
  }
  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    if (!mounted) return;
    state = prefs.getBool('dark') == true ? ThemeMode.dark : ThemeMode.light;
  }

  Future<void> toggle() async {
    state = state == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('dark', state == ThemeMode.dark);
  }
}
