#!/usr/bin/env node
// Build README.md, the contribution city SVG, the interactive city page and
// the local preview from public GitHub data.

import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchGithubData } from './lib/github.mjs';
import { renderCity } from './lib/city.mjs';
import { renderCityPage } from './lib/city-page.mjs';
import { renderPreview } from './lib/preview.mjs';
import { esc } from './lib/theme.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const PREVIEW = path.join(ROOT, 'preview');
const KEEP_ASSETS = new Set(['contribution-city.svg']);

function gitasciiUrls(config, login) {
  const repo = config.pagesRepo || login;
  const base = `https://raw.githubusercontent.com/${login.toLowerCase()}/${repo}/gitascii/profiles/default`;
  const preview = `https://gitascii.com/api/${encodeURIComponent(login)}?preset=1&template=wrapped`;
  return { base, preview };
}

function renderReadme({ config, data, stats, cityUrl }) {
  const total = stats.total.toLocaleString('en-US');
  const { base, preview } = gitasciiUrls(config, data.user.login);

  return `<div align="center">
  <img src="https://i.pinimg.com/originals/42/b4/22/42b4229a9ec3145edaa895b2415dd720.gif" alt="Banner" width="100%" />
</div>

## The city I built this year

<div align="center">
  <a href="${esc(cityUrl)}"><img src="assets/contribution-city.svg" alt="Isometric pixel-art city of my GitHub contributions: ${esc(total)} contributions on ${esc(String(stats.activeDays))} active days" width="100%" /></a>
  <br />
  <sub>Every building is a day; taller means more contributions. <a href="${esc(cityUrl)}">Open the city and hover a building</a> to see the day and the contribution count.</sub>
</div>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${esc(base)}/dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="${esc(base)}/light.svg">
    <img alt="GitAscii Profile" src="${esc(base)}/dark.svg" width="100%">
  </picture>
  <br />
  <sub><a href="${esc(preview)}">Open the live preview</a></sub>
</div>
`;
}

async function main() {
  const configPath = path.join(ROOT, 'profile.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  if (!config.username) throw new Error('profile.config.json needs a "username".');
  const generatedAt = new Date();

  console.log(`Fetching public GitHub data for @${config.username} ...`);
  const data = await fetchGithubData(config);
  for (const warning of data.warnings) console.warn(`Warning: ${warning}`);

  const stats = data.contributions;
  if (stats.days.length === 0) throw new Error('No contribution days found.');

  await mkdir(ASSETS, { recursive: true });
  await mkdir(PREVIEW, { recursive: true });

  // Remove assets that the profile no longer uses.
  const oldAssets = await readdir(ASSETS).catch(() => []);
  await Promise.all(
    oldAssets
      .filter((name) => !KEEP_ASSETS.has(name))
      .map((name) => unlink(path.join(ASSETS, name))),
  );

  const citySvg = renderCity({
    days: stats.days,
    stats,
    username: data.user.login,
    generatedAt,
  });
  await writeFile(path.join(ASSETS, 'contribution-city.svg'), citySvg, 'utf8');

  // GitHub Pages for the profile repository: https://<user>.github.io/<repo>/city/
  const repoName = config.pagesRepo || data.user.login;
  const cityUrl = config.cityUrl || `https://${data.user.login.toLowerCase()}.github.io/${repoName}/city/`;
  const cityPage = renderCityPage({ citySvg, username: data.user.login, stats });
  await mkdir(path.join(ROOT, 'city'), { recursive: true });
  await writeFile(path.join(ROOT, 'city', 'index.html'), cityPage, 'utf8');

  const readme = renderReadme({ config, data, stats, cityUrl });
  await writeFile(path.join(ROOT, 'README.md'), readme, 'utf8');

  const previewHtml = renderPreview({ config, data, stats, cityUrl: '../city/index.html' });
  await writeFile(path.join(PREVIEW, 'index.html'), previewHtml, 'utf8');

  console.log('');
  console.log(`@${data.user.login} · ${data.user.name}`);
  console.log(`  Contributions: ${stats.total} (${stats.activeDays} active days, best streak ${stats.bestStreak})`);
  console.log(`  Busiest day:   ${stats.busiest.date} (${stats.busiest.count})`);
  console.log('  GitAscii link: gitascii.com/api/' + data.user.login + '?preset=1&template=wrapped');
  console.log('');
  console.log('Wrote README.md, assets/contribution-city.svg, city/index.html, preview/index.html');
}

main().catch((error) => {
  console.error(`Generation failed: ${error.message}`);
  process.exit(1);
});
