#!/usr/bin/env node
// Build README.md, SVG assets and the local preview from public GitHub data.

import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchAvatar, fetchGithubData, pickProjects } from './lib/github.mjs';
import { renderBanner } from './lib/banner.mjs';
import { renderCity } from './lib/city.mjs';
import { renderCityPage } from './lib/city-page.mjs';
import { renderProjectCard, renderStats } from './lib/cards.mjs';
import { projectAssetPath, renderPreview } from './lib/preview.mjs';
import { esc } from './lib/theme.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const PREVIEW = path.join(ROOT, 'preview');

const DEFAULT_THEME = {
  accent: '#6ff2d6',
  ink: '#eafff8',
  muted: '#86cfc4',
  panel: '#0b141b',
  border: '#1c2b36',
};

function formatDate(date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function getSocials(config) {
  const socials = Array.isArray(config.socials) ? [...config.socials] : [];
  if (config.website && !socials.some((social) => social.url === config.website)) {
    socials.push({ label: 'Website', url: config.website });
  }
  return socials;
}

function renderReadme({ config, data, projects, stats, generatedAt, avatarSrc, cityUrl }) {
  const name = config.displayName || data.user.name;
  const roles = config.roles || data.user.bio || '';
  const socials = getSocials(config);
  const total = stats.total.toLocaleString('en-US');
  const stars = data.stars.toLocaleString('en-US');
  const commits = data.commitTotal === null ? 'N/A' : data.commitTotal.toLocaleString('en-US');

  const rows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2);
    while (pair.length < 2) pair.push(null);
    const cells = pair
      .map((project) => {
        if (!project) return '<td width="50%"></td>';
        const repo = project.repo;
        return `<td width="50%" valign="top">
        <a href="${esc(repo.html_url)}"><img src="${projectAssetPath(repo.name)}" alt="${esc(repo.name)} project card" width="100%" /></a>
      </td>`;
      })
      .join('\n      ');
    rows.push(`<tr>\n      ${cells}\n    </tr>`);
  }

  const aboutMeta = `${data.user.followers} followers · ${data.user.publicRepos} repositories · ${stars} stars`;
  const footerLinks = socials.map((social) => `<a href="${esc(social.url)}">${esc(social.label)}</a>`).join(' · ');
  const footer = `${footerLinks ? `${footerLinks} · ` : ''}Last built ${esc(formatDate(generatedAt))}`;

  const gitasciiRepo = `${data.user.login.toLowerCase()}/${config.pagesRepo || data.user.login}`;
  const gitasciiBase = `https://raw.githubusercontent.com/${gitasciiRepo}/gitascii/profiles/default`;

  return `<div align="center">
  <img src="https://i.pinimg.com/originals/42/b4/22/42b4229a9ec3145edaa895b2415dd720.gif" alt="Banner" width="100%" />
</div>

<div align="center">
  <img src="assets/pixel-studio.svg" alt="Animated pixel-art studio banner for ${esc(name)}" width="100%" />
</div>

${esc(config.tagline || '')}

## The city I built this year

<div align="center">
  <a href="${esc(cityUrl)}"><img src="assets/contribution-city.svg" alt="Isometric pixel-art city of my GitHub contributions: ${esc(total)} contributions on ${esc(String(stats.activeDays))} active days" width="100%" /></a>
  <br />
  <sub>Every building is a day; taller means more contributions. <a href="${esc(cityUrl)}">Open the city and hover a building</a> to see the day and the contribution count.</sub>
</div>

## GitHub Wrapped

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${esc(gitasciiBase)}/dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="${esc(gitasciiBase)}/light.svg">
    <img alt="GitAscii Profile" src="${esc(gitasciiBase)}/dark.svg" width="100%">
  </picture>
  <br />
  <sub>GitHub Wrapped by <a href="https://gitascii.com/">GitAscii</a>. <a href="https://gitascii.com/api/Gimshi?preset=1&amp;template=wrapped">Open the live preview</a>.</sub>
</div>

## GitHub

<table>
  <tr>
    <td width="72%" valign="top">
      <sub>ABOUT</sub>
      <h3>${esc(name)}</h3>
      <p>${esc(roles)}</p>
      <sub>${esc(aboutMeta)}</sub>
    </td>
    <td width="28%" align="right" valign="top">
      <img src="${esc(avatarSrc)}" alt="${esc(data.user.login)} avatar" width="108" height="108" />
    </td>
  </tr>
</table>

<div align="center">
  <img src="assets/stats.svg" alt="Statistics: ${esc(total)} contributions, ${esc(commits)} public commits, ${esc(stars)} stars, ${esc(String(stats.bestStreak))} day best streak" width="100%" />
</div>

## Projects

<table>
    ${rows.join('\n    ')}
</table>

<div align="center">
  <sub>${footer}</sub>
</div>
`;
}

async function main() {
  const configPath = path.join(ROOT, 'profile.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  if (!config.username) throw new Error('profile.config.json needs a "username".');
  const theme = { ...DEFAULT_THEME, ...(config.theme || {}) };
  const generatedAt = new Date();

  console.log(`Fetching public GitHub data for @${config.username} ...`);
  const data = await fetchGithubData(config);
  for (const warning of data.warnings) console.warn(`Warning: ${warning}`);

  const projects = pickProjects(config, data);
  const stats = data.contributions;
  if (stats.days.length === 0) throw new Error('No contribution days found.');

  await mkdir(ASSETS, { recursive: true });
  await mkdir(PREVIEW, { recursive: true });

  // Remove stale project cards from earlier runs.
  const oldAssets = await readdir(ASSETS).catch(() => []);
  await Promise.all(
    oldAssets
      .filter((name) => /^project-.*\.svg$/.test(name))
      .map((name) => unlink(path.join(ASSETS, name))),
  );

  // Download the avatar so the README does not depend on a remote image.
  let avatarSrc = data.user.avatarUrl;
  try {
    await fetchAvatar(data.user.avatarUrl, path.join(ASSETS, 'avatar.png'));
    avatarSrc = 'assets/avatar.png';
  } catch (error) {
    data.warnings.push(`Avatar download failed (${error.message}); using the GitHub URL.`);
    console.warn(`Warning: ${data.warnings.at(-1)}`);
  }

  const bannerSvg = renderBanner({
    name: config.bannerName || data.user.name,
    commits: data.latestCommits,
    languages: data.topLanguages,
  });
  const citySvg = renderCity({
    days: stats.days,
    stats,
    username: data.user.login,
    theme,
    generatedAt,
  });
  const statsSvg = renderStats(
    {
      contributions: stats.total,
      commits: data.commitTotal,
      stars: data.stars,
      bestStreak: stats.bestStreak,
    },
    theme,
  );

  await writeFile(path.join(ASSETS, 'pixel-studio.svg'), bannerSvg, 'utf8');
  await writeFile(path.join(ASSETS, 'contribution-city.svg'), citySvg, 'utf8');
  await writeFile(path.join(ASSETS, 'stats.svg'), statsSvg, 'utf8');

  for (const project of projects) {
    const asset = projectAssetPath(project.repo.name);
    await writeFile(path.join(ROOT, asset), renderProjectCard(project, theme), 'utf8');
  }

  // GitHub Pages for the profile repository: https://<user>.github.io/<repo>/city/
  const repoName = config.pagesRepo || data.user.login;
  const cityUrl = config.cityUrl || `https://${data.user.login.toLowerCase()}.github.io/${repoName}/city/`;
  const cityPage = renderCityPage({ citySvg, username: data.user.login, stats });
  await mkdir(path.join(ROOT, 'city'), { recursive: true });
  await writeFile(path.join(ROOT, 'city', 'index.html'), cityPage, 'utf8');

  const readme = renderReadme({ config, data, projects, stats, generatedAt, avatarSrc, cityUrl });
  await writeFile(path.join(ROOT, 'README.md'), readme, 'utf8');

  const previewHtml = renderPreview({
    config: { ...config, socials: getSocials(config) },
    data,
    projects,
    stats,
    generatedAt,
    avatarSrc,
    cityUrl: '../city/index.html',
  });
  await writeFile(path.join(PREVIEW, 'index.html'), previewHtml, 'utf8');

  console.log('');
  console.log(`@${data.user.login} · ${data.user.name}`);
  console.log(`  Contributions: ${stats.total} (${stats.activeDays} active days, best streak ${stats.bestStreak})`);
  console.log(`  Busiest day:   ${stats.busiest.date} (${stats.busiest.count})`);
  console.log(`  Public commits: ${data.commitTotal === null ? 'unavailable' : data.commitTotal}`);
  console.log(`  Projects:      ${projects.map((project) => project.repo.name).join(', ') || 'none'}`);
  console.log(`  Languages:     ${data.topLanguages.map((language) => language.name).join(', ') || 'none'}`);
  console.log('');
  console.log('Wrote README.md, assets/*.svg, city/index.html, preview/index.html');
}

main().catch((error) => {
  console.error(`Generation failed: ${error.message}`);
  process.exit(1);
});
