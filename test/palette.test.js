import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, createPalette, parseColor, rgbToOklch, STEPS, toCss, toHtml, toTailwind, toTokens } from '../src/index.js';

// WCAG 2.2 written out again here, so a mistake in src/color.js cannot hide itself.
const luminance = (hex) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
  const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (x, y) => {
  const [a, b] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (a + 0.05) / (b + 0.05);
};

let seed = 20;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const randomHex = () => `#${Math.floor(random() * 0x1000000).toString(16).padStart(6, '0')}`;
const EXTREMES = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff', '#808080', '#010101', '#fefefe', '#0b1f4d', '#ffe14d', '#767676', '#777777'];
const BRANDS = [...EXTREMES, ...Array.from({ length: 500 }, randomHex)];

const SURFACES = ['bg', 'surface', 'surface-alt'];
const PROMISES = [
  ...SURFACES.map((s) => ['text', s, 7]),
  ...['muted', 'accent-text', 'success', 'warning', 'danger'].flatMap((role) => SURFACES.map((s) => [role, s, 4.5])),
  ...['success', 'warning', 'danger'].flatMap((role) => [[role, `${role}-soft`, 4.5], ['bg', role, 4.5]]),
  ['accent-text', 'accent-soft', 4.5], ['on-accent', 'accent', 4.5], ['on-accent', 'accent-hover', 4.5],
  ...SURFACES.map((s) => ['border-strong', s, 3]),
];

test('every promised contrast holds for any brand colour, in both themes', () => {
  for (const [i, brand] of BRANDS.entries()) {
    const { themes } = createPalette(brand, { exact: i % 3 === 0, gray: i % 5 === 0 });
    for (const [mode, roles] of Object.entries(themes)) {
      for (const [text, on, min] of PROMISES) {
        assert.ok(contrast(roles[text], roles[on]) >= min, `${brand} ${mode}: ${text} on ${on} is ${contrast(roles[text], roles[on])}`);
      }
    }
  }
});

test('audit reports the same pairs and ratios', () => {
  const palette = createPalette('#3b82f6');
  const pairs = audit(palette);
  assert.equal(pairs.length, PROMISES.length * 2);
  for (const { theme, text, on, ratio, min } of pairs) {
    assert.ok(Math.abs(ratio - contrast(palette.themes[theme][text], palette.themes[theme][on])) < 1e-9);
    assert.ok(PROMISES.some((p) => p[0] === text && p[1] === on && p[2] === min));
  }
});

test('the brand colour is in the scale unchanged, and steps get darker', () => {
  for (const brand of BRANDS) {
    const { scales, anchor } = createPalette(brand);
    assert.equal(scales.brand[anchor], brand);
    for (const scale of Object.values(scales)) {
      const lightness = STEPS.map((step) => rgbToOklch(parseColor(scale[step])).l);
      lightness.slice(1).forEach((l, i) => assert.ok(l < lightness[i], `${brand}: step ${STEPS[i + 1]} is not darker than ${STEPS[i]}`));
    }
  }
});

test('the scale keeps the hue of the brand', () => {
  for (const brand of ['#e4572e', '#3b82f6', '#2f6f4f', '#8b5cf6']) {
    const { h } = rgbToOklch(parseColor(brand));
    for (const step of STEPS) {
      const color = rgbToOklch(parseColor(createPalette(brand).scales.brand[step]));
      if (color.c > 0.05) assert.ok(Math.abs(((color.h - h + 540) % 360) - 180) < 3, `${brand} ${step}: ${color.h} vs ${h}`);
    }
  }
});

test('buttons: white text costs a small shift, --exact costs the white text', () => {
  const shifted = createPalette('#3b82f6');
  assert.equal(shifted.themes.light['on-accent'], '#ffffff');
  assert.notEqual(shifted.themes.light.accent, '#3b82f6');
  assert.match(shifted.notes.join(), /light: accent is/);
  const exact = createPalette('#3b82f6', { exact: true });
  assert.equal(exact.themes.light.accent, '#3b82f6');
  assert.notEqual(exact.themes.light['on-accent'], '#ffffff');
  // Yellow is too far from readable white text: it stays, with dark text.
  assert.equal(createPalette('#ffe14d').themes.light.accent, '#ffe14d');
  assert.equal(createPalette('#2f6f4f').themes.light.accent, '#2f6f4f');
  // A navy button would vanish on a dark page, so it is lightened there, but not with --exact.
  assert.ok(contrast(createPalette('#0b1f4d').themes.dark.accent, createPalette('#0b1f4d').themes.dark['surface-alt']) >= 3);
  for (const brand of ['#0b1f4d', '#3b82f6', '#777777']) {
    for (const roles of Object.values(createPalette(brand, { exact: true }).themes)) assert.equal(roles.accent, brand);
  }
});

test('hover differs from the button, also for black and white', () => {
  for (const brand of EXTREMES) {
    for (const roles of Object.values(createPalette(brand).themes)) assert.notEqual(roles.accent, roles['accent-hover'], brand);
  }
});

test('--gray removes the tint', () => {
  for (const hex of Object.values(createPalette('#e4572e', { gray: true }).scales.neutral)) assert.match(hex, /^#(..)\1\1$/);
});

test('css and tailwind: both dark blocks override every role', () => {
  const palette = createPalette('#e4572e');
  for (const css of [toCss(palette), toTailwind(palette)]) {
    assert.equal(css.split('{').length, css.split('}').length);
    const [light, media, forced] = css.split(/@media[^{]*\{|:root\[data-theme="dark"\]/).map((part) => Object.fromEntries([...part.matchAll(/--color-([\w-]+): (#[\da-f]{6});/g)].map((m) => [m[1], m[2]])));
    assert.deepEqual(media, palette.themes.dark);
    assert.deepEqual(forced, palette.themes.dark);
    assert.deepEqual(Object.keys(light).filter((name) => !/\d$/.test(name)), Object.keys(media));
    assert.equal(light['brand-500'], palette.scales.brand[500]);
  }
  assert.match(toTailwind(palette), /@theme \{/);
});

test('design tokens: components and hex agree', () => {
  const { light, brand } = toTokens(createPalette('#e4572e'));
  assert.equal(brand.$type, 'color');
  assert.deepEqual(brand[500].$value, { colorSpace: 'srgb', components: [0.89412, 0.34118, 0.18039], hex: '#e4572e' });
  for (const [name, { $value }] of Object.entries(light).filter(([key]) => key !== '$type')) {
    assert.doesNotMatch(name, /[{}.]|^\$/);
    assert.equal(`#${$value.components.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`, $value.hex);
  }
});

test('preview is one self-contained file', () => {
  const html = toHtml(createPalette('#e4572e'));
  assert.doesNotMatch(html, /https?:|@import|url\(|undefined|NaN/);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, target] of html.matchAll(/(?:for|aria-labelledby)="([^"]+)"|href="#([^"]+)"/g)) if (target) assert.ok(ids.includes(target), target);
});

test('rejects what is not an opaque colour', () => {
  for (const value of ['', 'blurple', '#12', 'var(--x)', '#e4572e80', 'transparent']) assert.throws(() => createPalette(value), RangeError, value);
});
