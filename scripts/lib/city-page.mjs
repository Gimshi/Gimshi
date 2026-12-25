// Standalone interactive city page. The city SVG is inlined so a small script
// can show a tooltip with the date and contribution count for each building.

import { esc } from './theme.mjs';

export function renderCityPage({ citySvg, username, stats }) {
  const total = stats.total.toLocaleString('en-US');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>The city I built this year · @${esc(username)}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html { background: #04191c; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 20px 12px 32px;
    background: radial-gradient(1100px 520px at 50% 0%, rgba(30, 120, 108, 0.28), transparent 65%), #04191c;
    color: #eafff8;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  }
  header { text-align: center; }
  h1 { margin: 0 0 6px; font-size: clamp(20px, 3vw, 30px); letter-spacing: -0.01em; }
  p { margin: 0; color: #8fd2c7; font-size: clamp(12px, 1.6vw, 15px); }
  .stage { position: relative; width: min(1200px, 100%); border-radius: 24px; box-shadow: 0 28px 80px rgba(0, 0, 0, 0.45); }
  .stage > svg { display: block; width: 100%; height: auto; border-radius: 24px; }
  .stage g[data-tip] { cursor: pointer; }
  .stage g[data-tip]:hover { filter: brightness(1.35) saturate(1.1); }
  #tip {
    position: fixed;
    z-index: 10;
    pointer-events: none;
    opacity: 0;
    transform: translate(-50%, -100%);
    transition: opacity 0.12s ease;
    padding: 8px 11px;
    border-radius: 10px;
    border: 1px solid #2f9589;
    background: #06201f;
    color: #eafff8;
    font: 13px/1.35 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: nowrap;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
  }
  #tip strong { color: #6ff2d6; font-weight: 600; }
  #tip small { display: block; margin-top: 2px; color: #8fd2c7; font-size: 11px; }
  footer { color: #5f8f88; font-size: 12px; text-align: center; }
  footer a { color: #9fd8cf; text-decoration: none; }
  footer a:hover { text-decoration: underline; }
</style>
</head>
<body>
  <header>
    <h1>The city I built this year</h1>
    <p>${esc(total)} contributions on ${esc(String(stats.activeDays))} active days. Hover or tap a building to see its day and count.</p>
  </header>
  <div class="stage" id="stage">
${citySvg}
  </div>
  <div id="tip" role="status" aria-live="polite"></div>
  <footer>Every building is a day; taller means more contributions. <a href="https://github.com/${esc(username)}">Back to @${esc(username)} on GitHub</a></footer>
<script>
(() => {
  const stage = document.getElementById('stage');
  const tip = document.getElementById('tip');
  const buildings = stage.querySelectorAll('g[data-tip]');
  buildings.forEach((g) => {
    const title = g.querySelector(':scope > title');
    if (title) title.remove();
  });
  function show(event) {
    const g = event.target.closest ? event.target.closest('g[data-tip]') : null;
    if (!g) { tip.style.opacity = '0'; return; }
    const date = g.getAttribute('data-tip').split(' \\u2014 ')[0];
    const count = Number(g.getAttribute('data-count') || 0);
    tip.innerHTML = '<strong>' + count + ' contribution' + (count === 1 ? '' : 's') + '</strong><small>' + date + '</small>';
    const pad = 14;
    const x = Math.min(Math.max(event.clientX, 90), window.innerWidth - 90);
    const y = Math.max(event.clientY - pad, 64);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
    tip.style.opacity = '1';
  }
  stage.addEventListener('pointermove', show);
  stage.addEventListener('pointerdown', show);
  stage.addEventListener('pointerleave', () => { tip.style.opacity = '0'; });
  document.addEventListener('scroll', () => { tip.style.opacity = '0'; }, { passive: true });
})();
</script>
</body>
</html>
`;
}
