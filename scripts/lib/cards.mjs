// Stats strip and project cards. SVG keeps the profile consistent on GitHub,
// which strips most custom CSS from Markdown.

import { languageColor } from './github.mjs';
import { esc, hashStr, mix, pixelText, rng, truncateAscii, wrapText } from './theme.mjs';

const MONO = `ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace`;
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;

export function renderStats({ contributions, commits, stars, bestStreak }, theme = {}) {
  const panel = theme.panel || '#0b141b';
  const border = theme.border || '#1c2b36';
  const ink = theme.ink || '#eafff8';
  const accent = theme.accent || '#6ff2d6';
  const cells = [
    { value: contributions.toLocaleString('en-US'), label: 'CONTRIBUTIONS', fill: accent },
    {
      value: commits === null || commits === undefined ? 'N/A' : commits.toLocaleString('en-US'),
      label: 'PUBLIC COMMITS',
      fill: ink,
    },
    { value: stars.toLocaleString('en-US'), label: 'STARS', fill: ink },
    { value: `${bestStreak}D`, label: 'BEST STREAK', fill: ink },
  ];
  const width = 1200;
  const height = 112;
  const cellW = width / cells.length;
  const body = cells
    .map((cell, index) => {
      const cx = cellW * index + cellW / 2;
      const maxWidth = cellW - 36;
      const scale = Math.min(4, Math.max(2, Math.floor((maxWidth + 1) / (cell.value.length * 6))));
      return `
      ${index > 0 ? `<line x1="${cellW * index}" y1="26" x2="${cellW * index}" y2="86" stroke="${border}" stroke-width="2"/>` : ''}
      ${pixelText(cell.value, cx, 22, { scale, fill: cell.fill, anchor: 'middle' })}
      <text x="${cx}" y="76" text-anchor="middle" font-family="${MONO}" font-size="12" letter-spacing="2" fill="#8fa5b5">${esc(cell.label)}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Profile statistics: ${esc(cells.map((cell) => `${cell.value} ${cell.label.toLowerCase()}`).join(', '))}">
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${panel}" stroke="${border}" stroke-width="2"/>
  ${body}
</svg>
`;
}

function renderIcon(repo, baseColor) {
  const random = rng(`project-icon:${repo.name}:${repo.language || 'code'}`);
  const step = 5;
  const size = 4;
  const originX = 31;
  const originY = 34;
  const dark = mix(baseColor, '#0b141b', 0.55);
  const mid = mix(baseColor, '#0b141b', 0.08);
  const light = mix(baseColor, '#ffffff', 0.48);
  const parts = [];

  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 8; col++) {
      const roll = random();
      let fill = null;
      if (roll < 0.46) fill = null;
      else if (roll < 0.7) fill = dark;
      else if (roll < 0.92) fill = mid;
      else fill = light;

      // A few deterministic anchor pixels keep each icon readable as one emblem.
      const centreSeed = hashStr(`${repo.name}:${row}`);
      if ((col === 7 || col === 8) && row > 1 && row < 14 && centreSeed % 5 !== 0 && fill === null) {
        fill = mid;
      }
      if (!fill) continue;
      const x1 = originX + col * step;
      const x2 = originX + (15 - col) * step;
      parts.push(`<rect x="${x1}" y="${originY + row * step}" width="${size}" height="${size}" fill="${fill}"/>`);
      parts.push(`<rect x="${x2}" y="${originY + row * step}" width="${size}" height="${size}" fill="${fill}"/>`);
    }
  }
  return parts.join('');
}

export function renderProjectCard(project, theme = {}) {
  const { repo, description } = project;
  const panel = theme.panel || '#0b141b';
  const border = theme.border || '#1c2b36';
  const ink = theme.ink || '#eafff8';
  const base = languageColor(repo.language);
  const iconTile = mix('#0b141b', base, 0.13);
  const title = truncateAscii(repo.name, 30);
  const language = repo.language || 'Other';
  const lines = wrapText(description, 43, 2);
  const descSvg = lines
    .map(
      (line, index) =>
        `<tspan x="134" ${index === 0 ? 'dy="0"' : 'dy="19"'}>${esc(line)}</tspan>`,
    )
    .join('');
  const langWidth = language.length * 7.8 + 16;
  const langX = 496 - langWidth;
  const starCount = String(repo.stargazers_count ?? 0);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="150" viewBox="0 0 520 150" role="img" aria-label="Project ${esc(repo.name)}">
  <title>${esc(repo.name)}${repo.language ? ` · ${esc(repo.language)}` : ''}</title>
  <rect x="1" y="1" width="518" height="148" rx="16" fill="${panel}" stroke="${border}" stroke-width="2"/>
  <rect x="20" y="23" width="100" height="100" rx="10" fill="${iconTile}" stroke="${border}" stroke-width="2"/>
  <g shape-rendering="crispEdges">${renderIcon(repo, base)}</g>
  ${pixelText(title, 134, 27, { scale: 2, fill: ink })}
  <text x="134" y="74" font-family="${SANS}" font-size="15" fill="#9db0c0">${descSvg}</text>
  <line x1="134" y1="108" x2="496" y2="108" stroke="${border}" stroke-width="1.5"/>
  ${pixelText('*', 134, 116, { scale: 2, fill: '#ffd166' })}
  ${pixelText(starCount, 155, 116, { scale: 2, fill: '#c8d6e2' })}
  <rect x="${langX}" y="120" width="9" height="9" fill="${base}" shape-rendering="crispEdges"/>
  <text x="${langX + 17}" y="130" font-family="${MONO}" font-size="13" fill="#9fb3c4">${esc(language)}</text>
</svg>
`;
}
