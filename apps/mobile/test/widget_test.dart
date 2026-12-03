import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:swiftroute/screens/welcome.dart';
import 'package:swiftroute/widgets/common.dart';
import 'package:swiftroute/widgets/dialogs.dart';

void main() {
  testWidgets('onboarding makes simulation explicit', (tester) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: WelcomeScreen())),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Try Live Demo'), 200);
    expect(find.text('Try Live Demo'), findsOneWidget);
    expect(find.text('Customer'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.textContaining('No real messages'),
      150,
    );
    expect(find.textContaining('No real messages'), findsOneWidget);
  });
  testWidgets('status badge exposes delivery state', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: StatusBadge('in_transit'))),
    );
    expect(find.text('In Transit'), findsOneWidget);
  });
  testWidgets('proof dialog validates and survives its closing animation', (
    tester,
  ) async {
    Map<String, dynamic>? result;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => TextButton(
              onPressed: () async {
                result = await showDialog<Map<String, dynamic>>(
                  context: context,
                  builder: (context) =>
                      const DeliveryActionDialog(status: 'delivered'),
                );
              },
              child: const Text('Open proof'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open proof'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirm'));
    await tester.pumpAndSettle();
    expect(find.text('Use demo code 4826'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).last, '4826');
    await tester.tap(find.text('Confirm'));
    await tester.pumpAndSettle();
    expect(result?['proof']['recipient'], 'Jamie Taylor');
    expect(tester.takeException(), isNull);
  });
  testWidgets('edit profile dialog retains controllers through dismissal', (
    tester,
  ) async {
    String? name;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => TextButton(
              onPressed: () async {
                name = await showDialog<String>(
                  context: context,
                  builder: (context) =>
                      const EditNameDialog(current: 'Jamie Taylor'),
                );
              },
              child: const Text('Edit name'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Edit name'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField), 'Jamie Quinn');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(name, 'Jamie Quinn');
    expect(tester.takeException(), isNull);
  });
  testWidgets('login dialog can be dismissed while fields are focused', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) => TextButton(
                onPressed: () => showDialog<void>(
                  context: context,
                  builder: (context) => const LoginDialog(),
                ),
                child: const Text('Open login'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open login'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      '012345678901234567890123',
    );
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(find.text('Sign in to your workspace'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
