import { audit, ratio, STEPS } from './palette.js';
import { formatRatio } from './color.js';

const PAIR_LABELS = { text: 'Text', muted: 'Muted', 'accent-text': 'Links', success: 'Success', warning: 'Warning', danger: 'Danger', 'on-accent': 'Button label', bg: 'Page on status fill', 'border-strong': 'Input outline' };

const swatch = (name, hex, ink, extra = '') =>
  `<button class="swatch${extra}" style="background:${hex};color:${ink}" data-copy="${hex}" aria-label="Copy ${name}, ${hex}"><b>${name}</b><span>${hex}</span></button>`;

function inkFor({ scales }, hex) {
  const [light, dark] = [scales.neutral[50], scales.neutral[950]];
  return ratio(light, hex) >= ratio(dark, hex) ? light : dark;
}

/** Lowest measured ratio of each text role in one theme, next to what is required. */
function ratioRows(palette, mode) {
  const rows = new Map();
  for (const pair of audit(palette).filter((p) => p.theme === mode)) {
    const row = rows.get(pair.text);
    if (!row || pair.ratio < row.ratio) rows.set(pair.text, pair);
  }
  const roles = palette.themes[mode];
  return [...rows.values()].map(({ text, on, ratio: lowest, min }) => `
        <tr><td><span class="chip" style="background:${roles[on]};color:${roles[text]}" aria-hidden="true">${text === 'border-strong' ? '<i></i>' : 'Ag'}</span>${PAIR_LABELS[text]}</td><td>${on}</td><td>${formatRatio(lowest)}</td><td>${min}</td></tr>`).join('');
}

function board(palette, mode) {
  const roles = palette.themes[mode];
  const style = [`color-scheme:${mode}`, ...Object.entries(roles).map(([name, hex]) => `--${name}:${hex}`)].join(';');
  const roleSwatches = ['bg', 'surface', 'surface-alt', 'border', 'border-strong', 'muted', 'text', 'accent', 'accent-hover', 'on-accent', 'accent-text', 'accent-soft', 'success', 'warning', 'danger'];
  return `
  <section class="half" style="${style}" aria-labelledby="${mode}-title">
    <div class="inner">
      <p class="mode" id="${mode}-title">${mode === 'light' ? 'Light' : 'Dark'}</p>
      <h2>Harbour ferries, evening</h2>
      <p class="lead">Crossings run until the last boat at 23:40. <span class="muted">Times are shown for the city pier.</span> <a href="#${mode}-ratios">See the ratios</a></p>

      <table class="times">
        <thead><tr><th>Leaves</th><th>To</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>19:10</td><td>North Shore</td><td><span class="tag success">On time</span></td></tr>
          <tr class="selected"><td>19:35</td><td>Lighthouse Island</td><td><span class="tag warning">Boarding late</span></td></tr>
          <tr><td>20:05</td><td>Old Dockyard</td><td><span class="tag danger">Cancelled</span></td></tr>
          <tr><td>20:20</td><td>North Shore</td><td><span class="muted">Scheduled</span></td></tr>
        </tbody>
      </table>

      <form class="book" onsubmit="return false">
        <label for="${mode}-name">Name on the ticket</label>
        <input id="${mode}-name" placeholder="As in your passport">
        <div class="actions"><button class="primary">Reserve a seat</button><button class="quiet">Choose another boat</button></div>
      </form>

      <ul class="roles">${roleSwatches.map((name) => `
        <li><button data-copy="${roles[name]}" aria-label="Copy ${name}, ${roles[name]}"><i style="background:${roles[name]}"></i><b>${name}</b><span>${roles[name]}</span></button></li>`).join('')}
      </ul>

      <table class="ratios" id="${mode}-ratios">
        <caption>Lowest contrast of each role</caption>
        <thead><tr><th>Role</th><th>Hardest on</th><th>Ratio</th><th>Needs</th></tr></thead>
        <tbody>${ratioRows(palette, mode)}
        </tbody>
      </table>
    </div>
  </section>`;
}

const STYLE = `
*{box-sizing:border-box;margin:0}
h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{font:17px/1.55 Charter,"Bitstream Charter","Sitka Text",Cambria,Georgia,serif;background:var(--n950)}
button,input,.scale,.said,.mode,th,.tag,.times td:first-child,.ratios,.roles,h2,label{font-family:Bahnschrift,"Avenir Next","Roboto Condensed","Helvetica Neue",sans-serif}
button{font-size:inherit;border:0;cursor:pointer;color:inherit;background:none;text-align:left}
:focus-visible{outline:3px solid currentColor;outline-offset:-5px}
.scale{display:flex}
.brand{height:min(58vh,30rem)}
.neutral{height:7.5rem}
.swatch{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;padding:.9rem .7rem;font-size:.82rem;line-height:1.35;transition:flex-grow .25s}
.swatch b{font-size:1.05rem;font-weight:700}
.swatch:hover{flex-grow:1.5}
.swatch.anchor{flex-grow:5.5;padding:1.4rem 1.6rem}
.anchor strong{font-size:clamp(2.4rem,6.7vw,7.5rem);line-height:.9;letter-spacing:-.02em;margin-bottom:auto;font-weight:700}
.anchor b{font-weight:400}
.halves{display:grid;grid-template-columns:1fr 1fr}
.half{background:var(--bg);color:var(--text);padding:clamp(2.5rem,6vw,5.5rem) clamp(1.25rem,4.5vw,4.5rem)}
.inner{max-width:35rem}
.half:first-child .inner{margin-left:auto}
.mode{color:var(--muted);font-size:1rem}
h2{font-size:clamp(1.9rem,3.2vw,2.9rem);line-height:1.05;letter-spacing:-.01em;margin:.35rem 0 1rem;text-wrap:balance}
.muted{color:var(--muted)}
.lead a{color:var(--accent-text);text-underline-offset:.18em}
table{width:100%;border-collapse:collapse}
th{text-align:left;font-weight:400;font-size:.88rem;color:var(--muted)}
.times{margin:2rem 0;background:var(--surface);border:1px solid var(--border)}
.times th,.times td{padding:.62rem 1rem}
.times tr+tr td,.times tbody tr:first-child td{border-top:1px solid var(--border)}
.times td:first-child{font-size:1.3rem;font-variant-numeric:tabular-nums;width:6rem}
.times .selected td{background:var(--surface-alt)}
.times .selected td:first-child{box-shadow:inset 4px 0 var(--accent)}
.tag{display:inline-block;padding:.1rem .5rem;font-size:.92rem;white-space:nowrap}
.success{color:var(--success);background:var(--success-soft)}
.warning{color:var(--warning);background:var(--warning-soft)}
.danger{color:var(--danger);background:var(--danger-soft)}
label{display:block;margin-bottom:.35rem}
input{width:100%;font-size:1.05rem;padding:.65rem .8rem;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:3px}
input::placeholder{color:var(--muted);opacity:1}
input:focus-visible,.actions button:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.actions{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.9rem}
.actions button{padding:.65rem 1.15rem;border-radius:3px;font-size:1.05rem}
.primary{background:var(--accent);color:var(--on-accent)}
.primary:hover{background:var(--accent-hover)}
.quiet{color:var(--accent-text)}
.quiet:hover{background:var(--accent-soft)}
.roles{list-style:none;padding:0;margin:3.2rem 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr));gap:.15rem 1rem}
.roles button{display:grid;grid-template-columns:2.1rem 1fr;gap:0 .7rem;align-items:center;width:100%;padding:.4rem 0;line-height:1.2;font-size:.92rem}
.roles i{grid-row:span 2;height:2.1rem;border:1px solid var(--border)}
.roles b{font-weight:400}
.roles span{color:var(--muted);font-size:.82rem}
.ratios{margin-top:2.6rem;font-size:.95rem;font-variant-numeric:tabular-nums}
.ratios caption{text-align:left;font-size:1.2rem;margin-bottom:.5rem}
.ratios td,.ratios th{padding:.38rem .5rem .38rem 0;border-bottom:1px solid var(--border)}
.ratios td:nth-child(2),.ratios td:nth-child(4){color:var(--muted)}
.chip{display:inline-grid;place-items:center;width:2.5rem;height:1.75rem;margin-right:.7rem;border:1px solid var(--border);vertical-align:middle}
.chip i{width:1.5rem;height:.85rem;border:1px solid}
.said{position:fixed;left:50%;bottom:1.4rem;transform:translateX(-50%);padding:.5rem 1rem;background:var(--n950);color:var(--n50);border:1px solid var(--n500)}
.said:empty{display:none}
@media (max-width:52rem){
  .halves{grid-template-columns:1fr}
  .half .inner{margin:0 auto!important}
  .scale{flex-direction:column;height:auto}
  .swatch{flex-direction:row;justify-content:space-between;align-items:baseline;padding:.6rem 1.25rem}
  .swatch.anchor{flex-wrap:wrap;padding:1.25rem 1.25rem 1rem;row-gap:4.5rem}
  .anchor strong{flex-basis:100%;margin:0;font-size:clamp(3rem,20vw,6rem)}
  .times th,.times td{padding-inline:.7rem}
  .times td:first-child{width:4.6rem}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
`;

const SCRIPT = `
const said = document.querySelector('.said');
let timer;
document.addEventListener('click', async (event) => {
  const hex = event.target.closest('[data-copy]')?.dataset.copy;
  if (!hex) return;
  try { await navigator.clipboard.writeText(hex); said.textContent = hex + ' copied'; } catch { said.textContent = hex; }
  clearTimeout(timer);
  timer = setTimeout(() => { said.textContent = ''; }, 1600);
});
`;

/** A self-contained page: both scales, and the same screen in the light and the dark theme side by side. */
export function toHtml(palette) {
  const { brand, anchor, scales } = palette;
  const brandSwatches = STEPS.map((step) => {
    const ink = inkFor(palette, scales.brand[step]);
    if (step !== anchor) return swatch(`${step}`, scales.brand[step], ink);
    return swatch(`brand ${step}`, brand, ink, ' anchor').replace('><b>', `><strong>${brand}</strong><b>`);
  }).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Palette ${brand}</title>
<style>:root{--n50:${scales.neutral[50]};--n500:${scales.neutral[500]};--n950:${scales.neutral[950]}}${STYLE}</style>
</head>
<body>
<header>
  <h1>Palette ${brand}</h1>
  <div class="scale brand">${brandSwatches}</div>
  <div class="scale neutral">${STEPS.map((step) => swatch(`${step}`, scales.neutral[step], inkFor(palette, scales.neutral[step]))).join('')}</div>
</header>
<main class="halves">${board(palette, 'light')}${board(palette, 'dark')}
</main>
<p class="said" role="status"></p>
<script>${SCRIPT}</script>
</body>
</html>
`;
}
