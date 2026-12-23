# huekit

![huekit: One brand colour in, a readable palette out](docs/cover.svg)

**You have one brand colour. You need forty more, in two themes, and all the text must stay readable.**

[Русская версия](README.ru.md)

huekit takes one colour and builds the whole set: a brand scale, matching neutrals, and named roles (`surface`, `muted`, `accent`, `on-accent`, `danger`...) for the light and the dark theme. Every text role reaches the WCAG contrast it needs on the surfaces it is meant for, whatever colour you start with.

```console
$ npx github:cacawaca/huekit "#e4572e"
Palette for #e4572e

         brand     neutral
  50     #fff4f1   #fef9f8
  ...
  500    #e4572e   #7f716d   <- your colour
  ...
  950    #430d00   #110a08

  role             light   ratio   dark    ratio
  bg               #fef9f8          #110a08
  surface          #ffffff          #201715
  text             #201715  15.72   #f7f1ef  13.15
  muted            #7a6c68   4.50   #ac9e9a   5.68
  accent           #d2461a          #d2461a
  on-accent        #ffffff   4.53   #ffffff   4.53
  accent-text      #c73b09   4.50   #fc7854   5.57
  success          #007f38   4.54   #61cb7c   7.24
  ...

ratio: the lowest WCAG contrast of this role on the surfaces it is meant for.
Note: light: accent is #d2461a instead of #e4572e, so that white text on it is readable.
Note: dark: accent is #d2461a instead of #e4572e, so that white text on it is readable.
Note: the brand colour is close to danger: give destructive buttons an icon or a clear label.
```

(Shortened: `...` stands for skipped lines.) No dependencies, no network.

## Usage

Needs Node.js 20 or newer.

```bash
npx github:cacawaca/huekit "#e4572e" --format html --out palette.html      # look at it first
npx github:cacawaca/huekit "#e4572e" --format css --out palette.css
npx github:cacawaca/huekit "#e4572e" --format tailwind --out theme.css
npx github:cacawaca/huekit "#e4572e" --format json --out palette.tokens.json
```

- **html**: one file with both scales and the same screen in light and dark side by side. Click a swatch to copy it.
- **css**: variables such as `--color-surface`. Dark follows the system and can be forced with `data-theme="dark"` or `class="dark"` on `<html>`.
- **tailwind**: a v4 `@theme`, giving `bg-surface`, `text-muted`, `bg-accent text-on-accent`, `bg-brand-500`. The roles switch themes by themselves, without `dark:`. It replaces Tailwind's own `neutral` scale.
- **json**: [W3C design tokens format](https://www.designtokens.org/tr/2025.10/).

## What is guaranteed

| Role | On | At least |
| :- | :- | :- |
| `text` | `bg`, `surface`, `surface-alt` | 7:1 |
| `muted`, `accent-text`, `success`, `warning`, `danger` | the same, and their own `-soft` background | 4.5:1 |
| `on-accent` | `accent`, `accent-hover` | 4.5:1 |
| `bg` as text | a solid `success`, `warning` or `danger` fill | 4.5:1 |
| `border-strong` (input outlines) | `bg`, `surface`, `surface-alt` | 3:1 |

`muted` has no `-soft` background. `border` is decorative and has no promise. The tests check this table for 515 brand colours, including black, white and pure yellow, with ratios computed from the final hex values.

## Options

| Option | Effect |
| :- | :- |
| `--exact` | keep the brand colour on buttons as it is. By default it may shift slightly so white text is readable, or become lighter in the dark theme so the button is visible |
| `--gray` | pure grey neutrals instead of a slight tint of the brand hue |
| `--out <file>`, `--force` | write to a file; `--force` overwrites an existing one |
| `--json` | the same as `--format json` |

Exit codes: 0 done, 2 bad usage or the file cannot be written. From JavaScript: `import { createPalette, toCss } from 'huekit'`.

## How it works

Lightness steps are set in OKLCH, where equal steps look equal, so a yellow scale and a blue scale have similar rhythm. Your colour takes the place of the nearest step unchanged and the others are spaced around it. Colours that do not fit in sRGB lose chroma, not hue. Text roles then move in lightness until the rounded hex passes.

## Limits

- One brand colour in, one brand scale out. It does not invent a secondary colour.
- Status colours have fixed hues. With a red or green brand they will sit close to it.
- Colours are sRGB hex; wide-gamut P3 is not used.
- Contrast is not all of accessibility: do not show status by colour alone.

## Related

[Leonardo](https://github.com/adobe/leonardo) lets you design scales by target contrast in a web interface and suits a large design system. [Radix Colors](https://github.com/radix-ui/colors) are hand-tuned ready-made scales. huekit is for getting a sound start from one hex in a second.

<!-- family -->
## More tools

Small, no dependencies, one job each.

| | |
| :- | :- |
| **Saving tokens** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Design** | [a11ypeek](https://github.com/cacawaca/a11ypeek) · [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Safety** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Code and agents** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Building AI apps** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Text and data** | [csvpeek](https://github.com/cacawaca/csvpeek) · [deslop](https://github.com/cacawaca/deslop) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

## License

MIT
