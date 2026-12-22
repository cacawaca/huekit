import { parseColor } from './color.js';
import { STEPS } from './palette.js';

const vars = (pairs, indent) => pairs.map(([name, value]) => `${indent}--color-${name}: ${value};`).join('\n');
const scaleVars = ({ scales }) => Object.entries(scales).flatMap(([name, scale]) => STEPS.map((step) => [`${name}-${step}`, scale[step]]));
const title = (palette) => `/* Palette for ${palette.brand}, made with huekit. */`;

// Follows the system, and can be forced with data-theme="light|dark" or class="light|dark" on <html>.
const darkBlocks = (roles) => `@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"], .light) {
    color-scheme: dark;
${vars(roles, '    ')}
  }
}

:root[data-theme="dark"],
:root.dark {
  color-scheme: dark;
${vars(roles, '  ')}
}
`;

export function toCss(palette) {
  const { light, dark } = palette.themes;
  return `${title(palette)}
:root {
  color-scheme: light;

${vars(scaleVars(palette), '  ')}

${vars(Object.entries(light), '  ')}
}

${darkBlocks(Object.entries(dark))}`;
}

/** Tailwind CSS v4: gives bg-surface, text-muted, bg-accent, text-on-accent, border-border, bg-brand-500 and so on. */
export function toTailwind(palette) {
  const { light, dark } = palette.themes;
  return `${title(palette)}
/* Import after "tailwindcss". Roles change with the theme by themselves: no dark: variants needed. */
@theme {
${vars(scaleVars(palette), '  ')}

${vars(Object.entries(light), '  ')}
}

:root {
  color-scheme: light;
}

${darkBlocks(Object.entries(dark))}`;
}

const token = (hex) => {
  const { r, g, b } = parseColor(hex);
  return { $value: { colorSpace: 'srgb', components: [r, g, b].map((v) => Number(v.toFixed(5))), hex } };
};
const group = (colors) => ({ $type: 'color', ...Object.fromEntries(Object.entries(colors).map(([name, hex]) => [name, token(hex)])) });

/** W3C design tokens format, 2025.10: https://www.designtokens.org/tr/2025.10/ */
export function toTokens({ brand, scales, themes }) {
  return {
    $description: `Palette for ${brand}, made with huekit.`,
    brand: group(scales.brand), neutral: group(scales.neutral), light: group(themes.light), dark: group(themes.dark),
  };
}
