import 'package:material_ui/material_ui.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:swiftroute/core/providers.dart';
import 'package:swiftroute/main.dart' as app;

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('customer request through driver proof and updated analytics', (
    tester,
  ) async {
    final network = <String>[];
    final frameworkErrors = <String>[];
    final originalErrorHandler = FlutterError.onError;
    FlutterError.onError = (details) {
      frameworkErrors.add(details.toString());
      originalErrorHandler?.call(details);
    };
    addTearDown(() {
      FlutterError.onError = originalErrorHandler;
      binding.reportData = {
        'frameworkErrors': frameworkErrors,
        'network': network,
      };
    });
    Future<void> tapAction(String label) async {
      network.add('ACTION $label');
      await tester.pumpAndSettle();
      final scrollable = find
          .byWidgetPredicate(
            (widget) =>
                widget is Scrollable &&
                widget.axisDirection == AxisDirection.down,
          )
          .first;
      final scrollState = tester.state<ScrollableState>(scrollable);
      scrollState.position.jumpTo(0);
      await tester.pump();
      try {
        await tester.scrollUntilVisible(
          find.text(label),
          200,
          scrollable: scrollable,
          maxScrolls: 50,
          duration: const Duration(milliseconds: 200),
        );
      } catch (error) {
        final visible = tester
            .widgetList<Text>(find.byType(Text))
            .map((w) => w.data)
            .whereType<String>()
            .join(' | ');
        throw TestFailure(
          'Action "$label" was unavailable. Visible text: $visible. Requests: ${network.join(' | ')}. $error',
        );
      }
      final button = find
          .ancestor(
            of: find.text(label),
            matching: find.byWidgetPredicate(
              (widget) => widget is ButtonStyleButton,
            ),
          )
          .first;
      await tester.ensureVisible(button);
      await tester.pump(const Duration(milliseconds: 200));
      expect(
        tester.widget<ButtonStyleButton>(button).onPressed,
        isNotNull,
        reason: '$label must be enabled',
      );
      await tester.tap(button);
      await tester.pumpAndSettle();
    }

    app.main();
    await tester.pumpAndSettle();
    await tapAction('Try Live Demo');
    await tester.pumpAndSettle(const Duration(seconds: 2));
    for (
      var i = 0;
      i < 30 && find.text('Send a package').evaluate().isEmpty;
      i++
    ) {
      await tester.pump(const Duration(seconds: 1));
    }
    expect(find.text('Send a package'), findsOneWidget);
    await tester.tap(find.text('Send a package'));
    await tester.pumpAndSettle();
    await tapAction('Confirm delivery');
    await tester.pumpAndSettle();
    for (var i = 0; i < 30 && find.text('Requested').evaluate().isEmpty; i++) {
      await tester.pump(const Duration(seconds: 1));
    }
    expect(find.text('Requested'), findsWidgets);
    final container = ProviderScope.containerOf(
      tester.element(find.byType(app.SwiftRouteApp)),
    );
    final api = container.read(apiProvider);
    api.dio.interceptors.add(
      InterceptorsWrapper(
        onResponse: (response, handler) {
          network.add(
            '${response.requestOptions.method} ${response.requestOptions.path} -> ${response.statusCode} ${response.data is Map ? response.data['status'] : ''}',
          );
          handler.next(response);
        },
        onError: (error, handler) {
          network.add(
            'ERROR ${error.requestOptions.path}: ${error.response?.statusCode} ${error.response?.data}',
          );
          handler.next(error);
        },
      ),
    );
    final session = container.read(sessionProvider.notifier);
    final deliveries = await api.get('/deliveries?limit=1');
    final id = deliveries['items'][0]['_id'] as String;
    await session.switchRole('admin');
    final before = (await api.get('/dashboard'))['completed'] as int;
    final drivers =
        (await api.get('/drivers?status=available&limit=100'))['items'] as List;
    final driver = drivers.firstWhere(
      (d) => d['email'] == 'driver@swiftroute.demo',
    );
    await api.post('/deliveries/$id/assign', {'driverId': driver['_id']});
    await session.authenticate('/demo/switch', {
      'role': 'driver',
      'driverId': driver['_id'],
    });
    await tester.pumpAndSettle();
    for (final stage in {
      'Accept assignment': 'accepted',
      'Confirm pickup': 'picked_up',
      'Start delivery': 'in_transit',
      'Start simulated tracking': 'in_transit',
    }.entries) {
      await tapAction(stage.key);
      String? actual;
      for (var i = 0; i < 30; i++) {
        actual = (await api.get('/deliveries/$id'))['status'] as String;
        if (actual == stage.value) break;
        await Future<void>.delayed(const Duration(milliseconds: 200));
        await tester.pump();
      }
      expect(
        actual,
        stage.value,
        reason: '${stage.key} must persist. Requests: ${network.join(' | ')}',
      );
    }
    await tester.pump(const Duration(seconds: 4));
    final location = (await api.get('/deliveries/$id'))['location'];
    expect(location['step'], greaterThan(0));
    await tapAction('Complete delivery');
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField).last, '4826');
    await tester.tap(find.text('Confirm'));
    await tester.pumpAndSettle();
    dynamic done;
    for (var i = 0; i < 40; i++) {
      await tester.pump(const Duration(milliseconds: 200));
      done = await api.get('/deliveries/$id');
      if (done['status'] == 'delivered') break;
    }
    expect(done['status'], 'delivered');
    expect(done['proof']['recipient'], 'Jamie Taylor');
    await session.switchRole('customer');
    expect((await api.get('/deliveries/$id'))['status'], 'delivered');
    await session.switchRole('admin');
    expect((await api.get('/dashboard'))['completed'], before + 1);
    expect(
      frameworkErrors,
      isEmpty,
      reason: 'The full flow must not emit Flutter framework exceptions.',
    );
  });
}
