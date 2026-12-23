# huekit

![huekit: из одного цвета вся читаемая палитра](docs/cover.svg)

**Есть один фирменный цвет. Нужно ещё сорок, в двух темах, и чтобы весь текст читался.**

[English version](README.md)

huekit берёт один цвет и строит весь набор: шкалу бренда, нейтральные тона к ней и роли с понятными именами (`surface`, `muted`, `accent`, `on-accent`, `danger`...) для светлой и тёмной темы. С какого бы цвета вы ни начали, каждая текстовая роль набирает нужный по WCAG контраст на своих поверхностях.

```console
$ npx github:cacawaca/huekit "#e4572e"
Palette for #e4572e

         brand     neutral
  50     #fff4f1   #fef9f8
  ...
  500    #e4572e   #7f716d   <- your colour
  ...

  role             light   ratio   dark    ratio
  bg               #fef9f8          #110a08
  text             #201715  15.72   #f7f1ef  13.15
  muted            #7a6c68   4.50   #ac9e9a   5.68
  accent           #d2461a          #d2461a
  on-accent        #ffffff   4.53   #ffffff   4.53
  ...

Note: light: accent is #d2461a instead of #e4572e, so that white text on it is readable.
```

(Вывод сокращён, `...` это пропущенные строки.) Без зависимостей и без сети.

## Запуск

Нужен Node.js 20 или новее.

```bash
npx github:cacawaca/huekit "#e4572e" --format html --out palette.html      # сначала посмотреть
npx github:cacawaca/huekit "#e4572e" --format css --out palette.css
npx github:cacawaca/huekit "#e4572e" --format tailwind --out theme.css
npx github:cacawaca/huekit "#e4572e" --format json --out palette.tokens.json
```

- **html**: один файл, где видны обе шкалы и один и тот же экран в светлой и тёмной теме рядом. Клик по образцу копирует цвет.
- **css**: переменные вида `--color-surface`. Тёмная тема следует за системой, её можно включить и вручную: `data-theme="dark"` или `class="dark"` на `<html>`.
- **tailwind**: `@theme` для v4 с классами `bg-surface`, `text-muted`, `bg-accent text-on-accent`, `bg-brand-500`. Роли сами меняются вместе с темой, `dark:` не нужен. Шкала `neutral` из Tailwind заменяется.
- **json**: [формат дизайн-токенов W3C](https://www.designtokens.org/tr/2025.10/).

## Что гарантируется

| Роль | На чём | Не меньше |
| :- | :- | :- |
| `text` | `bg`, `surface`, `surface-alt` | 7:1 |
| `muted`, `accent-text`, `success`, `warning`, `danger` | там же и на своём фоне `-soft` | 4.5:1 |
| `on-accent` | `accent`, `accent-hover` | 4.5:1 |
| `bg` как цвет текста | сплошная заливка `success`, `warning`, `danger` | 4.5:1 |
| `border-strong` (рамки полей) | `bg`, `surface`, `surface-alt` | 3:1 |

У `muted` нет фона `-soft`. `border` чисто декоративный, для него обещаний нет. Тесты проверяют эту таблицу на 515 цветах, включая чёрный, белый и чистый жёлтый; контраст считается по итоговым hex.

## Параметры

| Параметр | Что делает |
| :- | :- |
| `--exact` | оставить цвет бренда на кнопках как есть. По умолчанию он может немного сдвинуться, чтобы читался белый текст, или посветлеть в тёмной теме, чтобы кнопку было видно |
| `--gray` | чисто серые нейтральные тона, без лёгкого оттенка бренда |
| `--out <file>`, `--force` | записать в файл; `--force` перезаписывает существующий |
| `--json` | то же, что `--format json` |

Коды возврата: 0 готово, 2 неверный вызов или файл не записать. Из JavaScript: `import { createPalette, toCss } from 'huekit'`.

## Как это устроено

Шаги светлоты заданы в OKLCH, где равные шаги и выглядят равными, поэтому жёлтая и синяя шкалы получаются похожими по ритму. Ваш цвет без изменений встаёт на место ближайшего шага, остальные расставляются вокруг. Если цвет не помещается в sRGB, уменьшается насыщенность, а не оттенок. Потом текстовые роли сдвигаются по светлоте, пока округлённый hex не пройдёт проверку.

## Ограничения

- Из одного цвета получается одна шкала. Второй фирменный цвет huekit не придумывает.
- Оттенки статусов постоянные. Если бренд красный или зелёный, они окажутся рядом с ним.
- Цвета только в sRGB, широкий охват P3 не используется.
- Контраст это ещё не вся доступность: не показывайте статус одним лишь цветом.

## Похожее

[Leonardo](https://github.com/adobe/leonardo) строит шкалы по заданному контрасту в веб-интерфейсе и подходит большим дизайн-системам. [Radix Colors](https://github.com/radix-ui/colors) это готовые шкалы, настроенные вручную. huekit нужен, чтобы за секунду получить хорошую основу из одного hex.

<!-- family -->
## Другие инструменты

Маленькие, без зависимостей, каждый делает одно дело.

| | |
| :- | :- |
| **Экономия токенов** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Дизайн** | [a11ypeek](https://github.com/cacawaca/a11ypeek) · [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Безопасность** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Код и агенты** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Разработка ИИ-приложений** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Тексты и данные** | [csvpeek](https://github.com/cacawaca/csvpeek) · [deslop](https://github.com/cacawaca/deslop) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

Лицензия: MIT
