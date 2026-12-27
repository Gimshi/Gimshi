// Local preview page. It mirrors the README content in a dark GitHub-like shell
// so the profile can be checked without pushing to GitHub.

import { esc } from './theme.mjs';

export function renderPreview({ config, data, stats, cityUrl = '../city/index.html' }) {
  const login = data.user.login;
  const total = stats.total.toLocaleString('en-US');
  const repo = config.pagesRepo || login;
  const gitasciiBase = `https://raw.githubusercontent.com/${login.toLowerCase()}/${repo}/gitascii/profiles/default`;
  const gitasciiPreview = `https://gitascii.com/api/${encodeURIComponent(login)}?preset=1&template=wrapped`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(login)} · GitHub profile preview</title>
<style>
  :root { color-scheme: dark; --bg: #06051a; --border: #2c2463; --ink: #f6f2ff; --muted: #c3b8ff; }
  * { box-sizing: border-box; }
  html { background: var(--bg); }
  body {
    margin: 0;
    padding: 28px 16px 56px;
    background: radial-gradient(1100px 520px at 50% -8%, rgba(106, 75, 224, 0.25), transparent 65%), var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    line-height: 1.55;
  }
  .shell { width: 100%; max-width: 1020px; margin: 0 auto; }
  .window { border: 1px solid var(--border); border-radius: 18px; background: #0a0820; overflow: hidden; box-shadow: 0 28px 80px rgba(0, 0, 0, 0.45); }
  .window-bar {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 16px; background: #100d2e; border-bottom: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13px; color: #a99ce6;
  }
  .dots { display: flex; gap: 6px; margin-right: 8px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; display: block; }
  .dots i:nth-child(1) { background: #ff5f57; }
  .dots i:nth-child(2) { background: #febc2e; }
  .dots i:nth-child(3) { background: #28c840; }
  .window-bar .path { color: #e6e0ff; }
  .window-bar .spacer { flex: 1; }
  .pill { border: 1px solid #3d3285; border-radius: 999px; padding: 2px 10px; color: #c3b8ff; font-size: 12px; white-space: nowrap; }
  .readme { padding: 26px 28px 30px; }
  .banner { display: block; width: 100%; height: auto; border-radius: 14px; border: 1px solid var(--border); }
  h2 { font-size: clamp(26px, 4vw, 36px); line-height: 1.15; letter-spacing: -0.02em; margin: 34px 0 16px; color: #fbf9ff; }
  .city-wrap { text-align: center; margin-top: 30px; }
  .city-wrap img { display: block; width: 100%; height: auto; border-radius: 14px; }
  .caption { margin: 10px 0 0; color: var(--muted); font-size: 13px; }
  .caption a { color: #d9c8ff; }
  .note { margin: 18px 2px 0; text-align: center; color: #7d72c2; font-size: 12px; }
  @media (max-width: 720px) {
    body { padding: 14px 10px 36px; }
    .readme { padding: 16px 14px 22px; }
    .window-bar { padding: 10px 12px; font-size: 12px; }
  }
</style>
</head>
<body>
  <main class="shell">
    <div class="window">
      <div class="window-bar">
        <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="path">${esc(login)} / README.md</span>
        <span class="spacer"></span>
        <span class="pill">Preview</span>
      </div>
      <article class="readme">
        <img class="banner" src="https://i.pinimg.com/originals/42/b4/22/42b4229a9ec3145edaa895b2415dd720.gif" alt="Banner" />

        <section>
          <h2>The city I built this year</h2>
          <div class="city-wrap">
            <a href="${esc(cityUrl)}"><img src="../assets/contribution-city.svg" alt="Isometric pixel-art contribution city: ${esc(total)} contributions on ${esc(String(stats.activeDays))} active days" /></a>
            <p class="caption">Every building is a day; taller means more contributions. <a href="${esc(cityUrl)}">Open the city and hover a building</a> to see the day and the contribution count.</p>
          </div>
        </section>

        <section>
          <div class="city-wrap">
            <picture>
              <source media="(prefers-color-scheme: dark)" srcset="${esc(gitasciiBase)}/dark.svg" />
              <source media="(prefers-color-scheme: light)" srcset="${esc(gitasciiBase)}/light.svg" />
              <img src="${esc(gitasciiBase)}/dark.svg" alt="GitAscii Profile" />
            </picture>
            <p class="caption"><a href="${esc(gitasciiPreview)}">Open the live preview</a></p>
          </div>
        </section>

        <p class="note">Local preview of the README. GitHub uses its own theme and Markdown renderer.</p>
      </article>
    </div>
  </main>
</body>
</html>
`;
}
