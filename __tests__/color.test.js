import { normalizeHex, hexToHsl, hslToHex, mix, contrastRatio, readableOn, rgbToHex, hexToRgb } from '../src/utils/color';

describe('hex handling', () => {
  test.each([
    ['#1ed760', '#1ED760'], ['1ED760', '#1ED760'], ['#abc', '#AABBCC'], ['  #FfF ', '#FFFFFF'],
  ])('normalizes %s', (i, o) => expect(normalizeHex(i)).toBe(o));
  test.each(['', '#12', '#12345', '#1234567', '#GGGGGG', '#12345678', null, undefined, 42, '#1ED76'])('rejects %p', (v) => expect(normalizeHex(v)).toBeNull());
});
describe('conversions', () => {
  test('rgb <-> hex roundtrip', () => expect(rgbToHex(hexToRgb('#1ED760'))).toBe('#1ED760'));
  test('hsl roundtrip stays within 1 step', () => {
    for (const hex of ['#1ED760', '#A78BFA', '#FF784F', '#101311', '#FFFFFF', '#000000']) {
      const back = hexToRgb(hslToHex(hexToHsl(hex))), orig = hexToRgb(hex);
      for (const k of ['r', 'g', 'b']) expect(Math.abs(back[k] - orig[k])).toBeLessThanOrEqual(1);
    }
  });
  test('mix endpoints', () => { expect(mix('#000000', '#FFFFFF', 0)).toBe('#000000'); expect(mix('#000000', '#FFFFFF', 1)).toBe('#FFFFFF'); expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080'); });
});
describe('contrast', () => {
  test('black/white is 21', () => expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1));
  test('readableOn picks dark text on bright accent, light on dark', () => {
    expect(readableOn('#1ED760')).toBe('#101311');
    expect(readableOn('#101311')).toBe('#FFFFFF');
  });
});
