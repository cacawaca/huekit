#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { audit, createPalette, formatRatio, STEPS, toCss, toHtml, toTailwind, toTokens } from '../src/index.js';

const USAGE = `huekit - one brand colour in, a readable light and dark palette out

Usage:
  huekit "#e4572e"                                 show the palette and its contrast ratios
  huekit "#e4572e" --format css --out palette.css  write it for your project

Options:
  --format <name>   report (default), css, tailwind (v4 @theme), json (W3C design tokens), html (preview page)
  --out <file>      write to a file instead of the terminal
  --force           let --out overwrite an existing file
  --exact           keep the brand colour on buttons as it is; use dark text on it if white is unreadable
  --gray            pure grey neutrals instead of a slight tint of the brand hue
  --json            the same as --format json
  --help, --version

The colour can be hex, a CSS name, rgb(), hsl(), hwb(), oklab() or oklch().

Exit codes: 0 done, 2 bad usage or the file cannot be written.
`;

const FORMATS = {
  report, css: toCss, tailwind: toTailwind, html: toHtml,
  json: (palette) => `${JSON.stringify(toTokens(palette), null, 2)}\n`,
};

class UsageError extends Error {}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: 'string' }, out: { type: 'string', short: 'o' }, force: { type: 'boolean' }, exact: { type: 'boolean' }, gray: { type: 'boolean' },
      json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.help) return process.stdout.write(USAGE);
  if (values.version) return console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
  if (positionals.length !== 1) throw new UsageError(positionals.length ? 'give one colour' : 'no colour given');
  const format = values.json ? 'json' : values.format ?? 'report';
  if (!Object.hasOwn(FORMATS, format)) throw new UsageError(`unknown format: ${format}`);

  let palette;
  try {
    palette = createPalette(positionals[0], values);
  } catch (error) {
    if (error instanceof RangeError) throw new UsageError(error.message);
    throw error;
  }
  if (!values.out) return process.stdout.write(FORMATS[format](palette, process.stdout.isTTY && !process.env.NO_COLOR));
  if (existsSync(values.out) && !values.force) throw new UsageError(`${values.out} already exists; add --force to overwrite it`);
  writeFileSync(values.out, FORMATS[format](palette));
  console.log(`Wrote ${values.out}`);
}

function report(palette, colored = false) {
  const block = (hex) => {
    if (!colored) return '';
    const [r, g, b] = hex.match(/[\da-f]{2}/g).map((v) => parseInt(v, 16));
    return `\x1b[48;2;${r};${g};${b}m    \x1b[0m `;
  };
  const cell = (hex) => `${block(hex)}${hex}`;
  const { scales, themes, notes } = palette;
  const lines = [`Palette for ${palette.brand}`, '', '         brand     neutral'];
  if (colored) lines[2] = '         brand          neutral';
  for (const step of STEPS) lines.push(`  ${String(step).padEnd(5)}  ${cell(scales.brand[step])}   ${cell(scales.neutral[step])}${step === palette.anchor ? '   <- your colour' : ''}`);

  const lowest = {};
  for (const { theme, text, ratio } of audit(palette)) lowest[`${theme} ${text}`] = Math.min(ratio, lowest[`${theme} ${text}`] ?? Infinity);
  const contrastOf = (theme, role) => (role !== 'bg' && lowest[`${theme} ${role}`] ? formatRatio(lowest[`${theme} ${role}`]) : '').padStart(6);
  const pad = colored ? ' '.repeat(5) : '';
  lines.push('', `  role             light  ${pad} ratio   dark   ${pad} ratio`);
  for (const role of Object.keys(themes.light)) {
    lines.push(`  ${role.padEnd(15)}  ${cell(themes.light[role])} ${contrastOf('light', role)}   ${cell(themes.dark[role])} ${contrastOf('dark', role)}`.trimEnd());
  }
  lines.push('', 'ratio: the lowest WCAG contrast of this role on the surfaces it is meant for.', ...notes.map((note) => `Note: ${note}.`));
  return `${lines.join('\n')}\n`;
}

try {
  main();
} catch (error) {
  process.exitCode = 2;
  if (error instanceof UsageError || error.code?.startsWith('ERR_PARSE_ARGS')) console.error(`${error.message}\n\n${USAGE}`);
  else if (error.syscall) console.error(`huekit: ${error.message}`);
  else console.error(error);
}
