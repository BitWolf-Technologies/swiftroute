import 'package:flutter_test/flutter_test.dart';
import 'package:swiftroute/core/domain.dart';

void main() {
  test('delivery quotes use integer minor units', () {
    expect(quoteFee('small', 'standard'), 650);
    expect(quoteFee('large', 'express'), 1700);
  });
  test('status labels are readable', () {
    expect(statusLabel('in_transit'), 'In Transit');
  });
  test('fictional route is bounded', () {
    expect(route.length, 11);
    for (final p in route) {
      expect(p.$1, inInclusiveRange(0, 100));
      expect(p.$2, inInclusiveRange(0, 100));
    }
  });
}
