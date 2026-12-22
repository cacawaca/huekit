import { contrast, deltaE, oklchToRgb, parseColor, rgbToOklch, toHex } from './color.js';

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const BRAND_LIGHTNESS = [0.975, 0.94, 0.885, 0.81, 0.72, 0.635, 0.555, 0.48, 0.41, 0.345, 0.255];
const BRAND_CHROMA = [0.12, 0.25, 0.45, 0.7, 0.92, 1, 1, 0.9, 0.78, 0.65, 0.48];
const NEUTRAL_LIGHTNESS = [0.985, 0.962, 0.92, 0.865, 0.71, 0.56, 0.45, 0.375, 0.28, 0.215, 0.155];
const NEUTRAL_CHROMA = [0.3, 0.4, 0.55, 0.7, 1, 1, 1, 0.95, 0.85, 0.8, 0.75];
const STATUS_HUES = { success: 150, warning: 70, danger: 25 };

const TEXT = 4.5; // WCAG 1.4.3
const STRONG = 7;
const SHAPE = 3; // WCAG 1.4.11: outlines of controls

const make = (l, c, h) => toHex(oklchToRgb({ l, c, h }));
const lch = (hex) => rgbToOklch(parseColor(hex));
export const ratio = (x, y) => contrast(parseColor(x), parseColor(y));
const passes = (color, others, min) => others.every((other) => ratio(color, other) >= min);

/** Move lightness in one direction until the colour, as rounded hex, reaches `min` against all others. */
function reach(hex, others, min, direction) {
  const { l, c, h } = lch(hex);
  let candidate = hex;
  for (let next = l; !passes(candidate, others, min); ) {
    next += direction * 0.002;
    if (next < 0 || next > 1) return direction > 0 ? '#ffffff' : '#000000';
    candidate = make(next, c, h);
  }
  return candidate;
}

/** 11 steps. The brand colour itself is one of them, unchanged; the others keep their distance to it. */
function brandScale(brand) {
  const { l, c, h } = lch(brand);
  const anchor = BRAND_LIGHTNESS.reduce((best, value, i) => (Math.abs(value - l) < Math.abs(BRAND_LIGHTNESS[best] - l) ? i : best), 0);
  const target = BRAND_LIGHTNESS[anchor];
  // A pastel or very dark brand has little chroma of its own; do not blow it up more than 2.5 times.
  const peak = Math.min(c / BRAND_CHROMA[anchor], c * 2.5);
  const scale = BRAND_LIGHTNESS.map((value, i) => {
    if (i === anchor) return brand;
    const lightness = value > target ? l + ((value - target) * (1 - l)) / (1 - target) : (value * l) / target;
    return make(lightness, peak * BRAND_CHROMA[i], h);
  });
  return { scale, anchor: STEPS[anchor] };
}

function neutralScale(brand, gray) {
  const { c, h } = lch(brand);
  const tint = gray ? 0 : Math.min(c * 0.12, 0.018);
  return NEUTRAL_LIGHTNESS.map((l, i) => make(l, tint * NEUTRAL_CHROMA[i], h));
}

const named = (scale) => Object.fromEntries(STEPS.map((step, i) => [step, scale[i]]));

/** The fill of main buttons and the text on it. White text is worth a small shift of the brand colour, unless `exact`. */
function accentFill(start, surfaces, { ink, exact, minShape }) {
  const white = '#ffffff';
  if (passes(white, [start], TEXT)) return { accent: start, onAccent: white };
  if (!exact) {
    const darker = reach(start, [white], TEXT, -1);
    if (deltaE(parseColor(darker), parseColor(start)) <= 0.07 && passes(darker, surfaces, minShape)) return { accent: darker, onAccent: white };
  }
  // Below 4.5 with white means above 4.6 with black, so black always works; the tinted ink usually does.
  return { accent: start, onAccent: passes(ink, [start], TEXT) ? ink : '#000000' };
}

/** Move away from the text colour, so contrast only grows; pure black and white can only move towards it. */
function hoverFill(accent, onAccent) {
  const { l, c, h } = lch(accent);
  const step = onAccent === '#ffffff' ? -0.05 : 0.05;
  const inside = l + step > 0.02 && l + step < 0.995;
  return make(l + (inside ? step : -2 * step), c, h);
}

function theme(mode, brand, brandSteps, neutral, options) {
  const dark = mode === 'dark';
  const away = dark ? 1 : -1; // the direction that gives text more contrast
  const bg = dark ? neutral[950] : neutral[50];
  const surface = dark ? neutral[900] : '#ffffff';
  const surfaceAlt = dark ? neutral[800] : neutral[100];
  const surfaces = [bg, surface, surfaceAlt];
  const { h, c } = lch(brand);
  const soft = (hue, chroma) => (dark ? make(0.27, Math.min(chroma, 0.055), hue) : make(0.955, Math.min(chroma, 0.03), hue));

  // On a dark page a navy button would disappear, so there the fill must stand out from the surfaces.
  const minShape = dark ? SHAPE : 1;
  const start = options.exact || passes(brand, surfaces, minShape) ? brand : reach(brand, surfaces, minShape, away);
  const { accent, onAccent } = accentFill(start, surfaces, { ink: neutral[950], exact: options.exact, minShape });

  const accentSoft = soft(h, c);
  const roles = {
    bg, surface, 'surface-alt': surfaceAlt,
    text: reach(neutral[dark ? 100 : 900], surfaces, STRONG, away),
    muted: reach(neutral[dark ? 400 : 500], surfaces, TEXT, away),
    border: neutral[dark ? 700 : 200],
    'border-strong': reach(neutral[dark ? 500 : 400], surfaces, SHAPE, away),
    accent, 'accent-hover': hoverFill(accent, onAccent), 'on-accent': onAccent,
    'accent-text': reach(brandSteps[dark ? 400 : 600], [...surfaces, accentSoft], TEXT, away),
    'accent-soft': accentSoft,
  };
  for (const [name, hue] of Object.entries(STATUS_HUES)) {
    const softColor = soft(hue, 0.05);
    roles[name] = reach(make(dark ? 0.76 : 0.56, name === 'danger' ? 0.19 : 0.15, hue), [...surfaces, softColor], TEXT, away);
    roles[`${name}-soft`] = softColor;
  }
  return roles;
}

/** createPalette('#e4572e') -> { brand, anchor, scales: { brand, neutral }, themes: { light, dark } }; all colours are hex. */
export function createPalette(input, { exact = false, gray = false } = {}) {
  const color = parseColor(input);
  if (!color) throw new RangeError(`not a colour: ${input}`);
  if (color.a < 1) throw new RangeError('the brand colour must be opaque');
  const brand = toHex(color);
  const { scale, anchor } = brandScale(brand);
  const scales = { brand: named(scale), neutral: named(neutralScale(brand, gray)) };
  const themes = Object.fromEntries(['light', 'dark'].map((mode) => [mode, theme(mode, brand, scales.brand, scales.neutral, { exact })]));
  return { brand, anchor, scales, themes, notes: notesFor(brand, themes) };
}

function notesFor(brand, themes) {
  const notes = [];
  for (const [mode, { accent, 'on-accent': onAccent }] of Object.entries(themes)) {
    if (accent === brand) continue;
    const reason = onAccent === '#ffffff' && ratio(brand, '#ffffff') < TEXT ? 'white text on it is readable' : 'it stands out from the background';
    notes.push(`${mode}: accent is ${accent} instead of ${brand}, so that ${reason}`);
  }
  if (deltaE(parseColor(themes.light.accent), parseColor(themes.light.danger)) < 0.08) {
    notes.push('the brand colour is close to danger: give destructive buttons an icon or a clear label');
  }
  return notes;
}

/** Which roles may be put on which, and the ratio that is guaranteed. */
export const GUARANTEES = [
  { text: 'text', on: ['bg', 'surface', 'surface-alt'], min: STRONG },
  { text: 'muted', on: ['bg', 'surface', 'surface-alt'], min: TEXT },
  { text: 'accent-text', on: ['bg', 'surface', 'surface-alt', 'accent-soft'], min: TEXT },
  { text: 'success', on: ['bg', 'surface', 'surface-alt', 'success-soft'], min: TEXT },
  { text: 'warning', on: ['bg', 'surface', 'surface-alt', 'warning-soft'], min: TEXT },
  { text: 'danger', on: ['bg', 'surface', 'surface-alt', 'danger-soft'], min: TEXT },
  { text: 'on-accent', on: ['accent', 'accent-hover'], min: TEXT },
  { text: 'bg', on: ['success', 'warning', 'danger'], min: TEXT },
  { text: 'border-strong', on: ['bg', 'surface', 'surface-alt'], min: SHAPE },
];

/** Measure every guaranteed pair: [{ theme, text, on, ratio, min }] */
export function audit(palette) {
  return Object.entries(palette.themes).flatMap(([mode, roles]) => GUARANTEES.flatMap(({ text, on, min }) =>
    on.map((background) => ({ theme: mode, text, on: background, ratio: ratio(roles[text], roles[background]), min }))));
}
