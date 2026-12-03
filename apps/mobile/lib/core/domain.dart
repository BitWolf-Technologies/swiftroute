String statusLabel(String status) => status
    .split('_')
    .map((s) => s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}')
    .join(' ');
String money(num cents) => '\$${(cents / 100).toStringAsFixed(2)}';
int quoteFee(String size, String priority) =>
    650 +
    (size == 'large'
        ? 600
        : size == 'medium'
        ? 250
        : 0) +
    (priority == 'express' ? 450 : 0);
const zones = [
  'Northbank',
  'Old Town',
  'Westhaven',
  'Riverside',
  'Midtown',
  'Eastwood',
];
const route = [
  (23.0, 69.0),
  (29.0, 69.0),
  (34.0, 62.0),
  (40.0, 62.0),
  (44.0, 54.0),
  (51.0, 54.0),
  (56.0, 47.0),
  (63.0, 47.0),
  (69.0, 37.0),
  (76.0, 37.0),
  (80.0, 29.0),
];
