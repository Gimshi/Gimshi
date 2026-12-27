// Local preview page. It mirrors the README content in a dark GitHub-like shell
// so the profile can be checked without pushing to GitHub.

import { esc } from './theme.mjs';

function formatDate(date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

export function projectAssetPath(repoName) {
  return `assets/project-${slugify(repoName)}.svg`;
}

export function renderPreview({ config, data, projects, stats, generatedAt, avatarSrc, cityUrl = '../city/index.html' }) {
  const theme = config.theme || {};
  const name = config.displayName || data.user.name;
  const login = data.user.login;
  const roles = config.roles || '';
  const socials = Array.isArray(config.socials) ? config.socials : [];
  const total = stats.total.toLocaleString('en-US');
  const commits = data.commitTotal === null ? 'N/A' : data.commitTotal.toLocaleString('en-US');
  const stars = data.stars.toLocaleString('en-US');
  const avatarUrl = avatarSrc.startsWith('http') ? avatarSrc : `../${avatarSrc}`;
  const gitasciiRepo = `${login.toLowerCase()}/${config.pagesRepo || login}`;
  const gitasciiBase = `https://raw.githubusercontent.com/${gitasciiRepo}/gitascii/profiles/default`;
  const cards = projects
    .map(
      (project) => `<a class="project" href="${esc(project.repo.html_url)}" target="_blank" rel="noopener">
        <img src="../${projectAssetPath(project.repo.name)}" alt="${esc(project.repo.name)} project card" loading="lazy" />
      </a>`,
    )
    .join('\n        ');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(name)} · GitHub profile preview</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #05090d;
    --panel: #0b141b;
    --border: #1c2b36;
    --ink: #e6edf3;
    --muted: #8b949e;
    --accent: ${theme.accent || '#6ff2d6'};
  }
  * { box-sizing: border-box; }
  html { background: var(--bg); }
  body {
    margin: 0;
    padding: 28px 16px 56px;
    background: radial-gradient(1100px 520px at 50% -8%, rgba(30, 86, 80, 0.22), transparent 65%), var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    line-height: 1.55;
  }
  .shell { width: 100%; max-width: 1020px; margin: 0 auto; }
  .window {
    border: 1px solid var(--border);
    border-radius: 18px;
    background: #070d12;
    overflow: hidden;
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.45);
  }
  .window-bar {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 16px;
    background: #0a1218;
    border-bottom: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13px; color: #93a4b2;
  }
  .dots { display: flex; gap: 6px; margin-right: 8px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; display: block; }
  .dots i:nth-child(1) { background: #ff5f57; }
  .dots i:nth-child(2) { background: #febc2e; }
  .dots i:nth-child(3) { background: #28c840; }
  .window-bar .path { color: #dbe7f0; }
  .window-bar .spacer { flex: 1; }
  .pill {
    border: 1px solid #2d3d4a; border-radius: 999px; padding: 2px 10px;
    color: #b8c7d4; font-size: 12px; white-space: nowrap;
  }
  .readme { padding: 26px 28px 30px; }
  .banner { display: block; width: 100%; height: auto; border-radius: 14px; border: 1px solid var(--border); }
  .tagline { margin: 18px 2px 30px; color: #c9d1d9; font-size: 16px; }
  h2 { font-size: clamp(26px, 4vw, 36px); line-height: 1.15; letter-spacing: -0.02em; margin: 0 0 16px; color: #f7fbff; }
  .section { margin-top: 34px; }
  .city-wrap { text-align: center; }
  .city-wrap img { display: block; width: 100%; height: auto; border-radius: 14px; }
  .caption { margin: 10px 0 0; color: var(--muted); font-size: 13px; }
  .about {
    display: flex; align-items: center; justify-content: space-between; gap: 22px;
    padding: 20px 22px;
    border: 1px solid var(--border); border-radius: 16px;
    background: linear-gradient(180deg, #0c151d, #0a1219);
  }
  .about .label { margin: 0 0 8px; color: var(--accent); font: 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.12em; }
  .about h3 { margin: 0 0 6px; font-size: 23px; line-height: 1.25; color: #f7fbff; letter-spacing: -0.01em; }
  .about .role { margin: 0; color: #c9d1d9; font-size: 15px; }
  .about .meta { margin: 12px 0 0; color: var(--muted); font-size: 12.5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .avatar { width: 104px; height: 104px; flex: 0 0 104px; object-fit: cover; border-radius: 10px; border: 2px solid #3a4853; background: #0b141b; }
  .stats { display: block; width: 100%; height: auto; margin-top: 16px; border-radius: 14px; }
  .projects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 6px; }
  .project { display: block; border-radius: 16px; transition: transform 0.18s ease, filter 0.18s ease; }
  .project:hover { transform: translateY(-2px); filter: brightness(1.08); }
  .project img { display: block; width: 100%; height: auto; border-radius: 16px; }
  .footer { margin-top: 30px; padding-top: 16px; border-top: 1px solid var(--border); text-align: center; color: var(--muted); font-size: 12.5px; }
  .footer a { color: #9fd8cf; text-decoration: none; }
  .footer a:hover { text-decoration: underline; }
  .note { margin: 14px 2px 0; text-align: center; color: #5f7486; font-size: 12px; }
  @media (max-width: 720px) {
    body { padding: 14px 10px 36px; }
    .readme { padding: 16px 14px 22px; }
    .window-bar { padding: 10px 12px; font-size: 12px; }
    .window-bar .host { display: none; }
    .about { align-items: flex-start; padding: 16px; gap: 14px; }
    .about h3 { font-size: 20px; }
    .avatar { width: 74px; height: 74px; flex-basis: 74px; }
    .projects { grid-template-columns: 1fr; gap: 12px; }
    .tagline { font-size: 15px; margin-bottom: 24px; }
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
        <img class="banner" style="margin-top: 16px;" src="../assets/pixel-studio.svg" alt="Animated pixel-art studio banner for ${esc(name)}" />
        <p class="tagline">${esc(config.tagline || '')}</p>

        <section>
          <h2>The city I built this year</h2>
          <div class="city-wrap">
            <a href="${esc(cityUrl)}"><img src="../assets/contribution-city.svg" alt="Isometric pixel-art contribution city: ${esc(total)} contributions on ${esc(String(stats.activeDays))} active days" /></a>
            <p class="caption">Every building is a day; taller means more contributions. <a href="${esc(cityUrl)}" style="color: #9fd8cf">Open the city and hover a building</a> to see the day and the contribution count.</p>
          </div>
        </section>

        <section class="section">
          <h2>GitHub Wrapped</h2>
          <div class="city-wrap">
            <picture>
              <source media="(prefers-color-scheme: dark)" srcset="${esc(gitasciiBase)}/dark.svg" />
              <source media="(prefers-color-scheme: light)" srcset="${esc(gitasciiBase)}/light.svg" />
              <img src="${esc(gitasciiBase)}/dark.svg" alt="GitAscii Profile" />
            </picture>
            <p class="caption">GitHub Wrapped by <a href="https://gitascii.com/" style="color: #d9c8ff">GitAscii</a>. <a href="https://gitascii.com/api/Gimshi?preset=1&amp;template=wrapped" style="color: #d9c8ff">Open the live preview</a>.</p>
          </div>
        </section>

        <section class="section">
          <h2>GitHub</h2>
          <div class="about">
            <div>
              <p class="label">&gt; ABOUT</p>
              <h3>${esc(name)}</h3>
              <p class="role">${esc(roles)}</p>
              <p class="meta">${esc(String(data.user.followers))} followers &nbsp;·&nbsp; ${esc(String(data.user.publicRepos))} repositories &nbsp;·&nbsp; ${esc(stars)} stars</p>
            </div>
            <img class="avatar" src="${esc(avatarUrl)}" alt="${esc(login)} avatar" />
          </div>
          <img class="stats" src="../assets/stats.svg" alt="Statistics: ${esc(total)} contributions, ${esc(commits)} public commits, ${esc(stars)} stars, ${esc(String(stats.bestStreak))} day best streak" />
        </section>

        <section class="section">
          <h2>Projects</h2>
          <div class="projects">
        ${cards}
          </div>
        </section>

        <div class="footer">
          ${socials
            .map((social) => `<a href="${esc(social.url)}">${esc(social.label)}</a>`)
            .join(' &nbsp;·&nbsp; ')}
          ${socials.length ? ' &nbsp;·&nbsp; ' : ''}Last built ${esc(formatDate(generatedAt))}
        </div>
        <p class="note">Local preview of the README. GitHub uses its own theme and Markdown renderer.</p>
      </article>
    </div>
  </main>
</body>
</html>
`;
}
