import { contrastRatio } from '../contrast';

test('known pair', () => expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 0));

test.each([
  ['#FFFFFF', '#120D0A'],
  ['#B8A89A', '#120D0A'],
  ['#FB923C', '#120D0A'],
  ['#1C0D02', '#F97316'],
  ['#1C0D02', '#F59E0B'],
  ['#F87171', '#120D0A'],
])('%s on %s is at least 4.5:1', (fg, bg) =>
  expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5),
);
