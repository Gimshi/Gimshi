// Isometric voxel-style contribution city at night. Every day of the public
// contribution calendar becomes one plot. A day with contributions becomes a
// tower lit with neon colours and warm windows.

import { clamp, esc, hashStr, pixelText, truncateAscii } from './theme.mjs';

const W = 1200;
const H = 620;

const HALF_W = 12;
const HALF_H = 7;
const BODY_W = 10;
const BODY_H = 6;
const FLOOR_H = 11;
const SLAB_DEPTH = 10;
const ORIGIN_X = 452;

const C = {
  bgA: '#141033',
  bgB: '#06051a',
  border: '#3a2f7d',
  tileA: '#1c1950',
  tileB: '#171443',
  tileLine: '#100e32',
  plinthLeft: '#1b1750',
  plinthRight: '#120f3a',
  plinthEdge: '#07061c',
  shadow: '#050418',
  corner: '#ffffff',
  windowOn: '#eaf6ff',
  windowWarm: '#ffd166',
  windowPink: '#ff8ad8',
  accent: '#ffb454',
  ink: '#f6f2ff',
  muted: '#c3b8ff',
  dim: '#8b7fd6',
  warm: '#ffd166',
  dot: '#6b5bd6',
  star: '#dfe6ff',
  cloud: '#8f7fe6',
  tree: '#ff7ac8',
  treeLight: '#ffc6ea',
  trunk: '#3d2a6b',
};

// Night-city neon families: violet, magenta, blue, amber, coral.
const FAMILIES = [
  { top: '#d9c2ff', left: '#9a7bff', right: '#5b3fd6', band: '#452fae', roof: '#f1e6ff', dark: '#2c1f7a' },
  { top: '#ffc6ec', left: '#ff7ac8', right: '#c93b93', band: '#9c2a72', roof: '#ffe0f5', dark: '#6b1c50' },
  { top: '#bfe9ff', left: '#5cb8ff', right: '#2a70e0', band: '#1f54b0', roof: '#e3f5ff', dark: '#163a80' },
  { top: '#ffe3ad', left: '#ffb454', right: '#d9772b', band: '#a8581d', roof: '#fff3d6', dark: '#733a12' },
  { top: '#ffd0c4', left: '#ff8a6b', right: '#e04a3c', band: '#ad352c', roof: '#ffe9e2', dark: '#7a241e' },
];

const WINDOW_LIGHTS = [C.windowWarm, C.windowOn, C.windowPink];

function floorsFor(count) {
  if (!count || count <= 0) return 0;
  return clamp(Math.round(2 + Math.log2(count + 1) * 2.4), 2, 12);
}

function formatTotal(total) {
  if (total >= 1000000) return `${(total / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (total >= 10000) return `${(total / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  if (total >= 1000) return `${(total / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(total);
}

function monthName(dateString) {
  const date = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '---';
  return new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
    .format(date)
    .toUpperCase();
}

function dayOfMonth(dateString) {
  const date = new Date(`${dateString}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? '?' : date.getUTCDate();
}

function humanDate(dateString) {
  const date = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function updateLabel(date) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return formatter.format(date).replaceAll(',', '').toUpperCase();
}

function buildBuilding(cell, x, y, busiestDate) {
  const h = cell.floors * FLOOR_H;
  const seed = hashStr(cell.date);
  const isBusiest = cell.date === busiestDate;
  const family = FAMILIES[seed % FAMILIES.length];
  const parts = [];

  // Soft shadow under the tower, still inside its plot.
  parts.push(
    `<polygon points="${-BODY_W},0 0,${BODY_H} ${BODY_W},0 ${BODY_W},2 0,${BODY_H + 2} ${-BODY_W},2" fill="${C.shadow}" opacity="0.55"/>`,
  );

  // Left, right and top faces.
  parts.push(
    `<polygon points="${-BODY_W},${-h} 0,${-h + BODY_H} 0,${BODY_H} ${-BODY_W},0" fill="${family.left}"/>`,
  );
  parts.push(
    `<polygon points="0,${-h + BODY_H} ${BODY_W},${-h} ${BODY_W},0 0,${BODY_H}" fill="${family.right}"/>`,
  );
  parts.push(
    `<polygon points="0,${-h - BODY_H} ${BODY_W},${-h} 0,${-h + BODY_H} ${-BODY_W},${-h}" fill="${family.top}"/>`,
  );
  parts.push(
    `<polygon points="0,${-h - BODY_H + 2} ${BODY_W - 4},${-h - 1} 0,${-h + BODY_H - 2} ${-BODY_W + 4},${-h + 1}" fill="${family.roof}" opacity="0.35"/>`,
  );

  // One horizontal seam per floor.
  for (let f = 1; f < cell.floors; f++) {
    const v = f * FLOOR_H;
    parts.push(
      `<polyline points="${-BODY_W},${-v} 0,${-v + BODY_H} ${BODY_W},${-v}" fill="none" stroke="${family.band}" stroke-width="1.5" opacity="0.9"/>`,
    );
  }
  // A thin highlight on the front corner.
  parts.push(
    `<line x1="0" y1="${-h + BODY_H}" x2="0" y2="${BODY_H}" stroke="${C.corner}" stroke-width="1" opacity="0.25"/>`,
  );

  // Windows: deterministic lit and unlit pixels on both faces.
  const litChance = 24 + Math.min(30, cell.floors * 3) + (isBusiest ? 16 : 0);
  for (let f = 0; f < cell.floors; f++) {
    const v1 = (f + 1) * FLOOR_H;
    for (let side = 0; side < 2; side++) {
      const wn = hashStr(`${cell.date}:${f}:${side}`);
      const lit = wn % 100 < litChance;
      const light = WINDOW_LIGHTS[(wn >>> 8) % WINDOW_LIGHTS.length];
      const fill = lit ? light : family.dark;
      const xw = side === 0 ? -7 : 4;
      const yw = -v1 + 5;
      let animate = '';
      if (lit && (wn >>> 3) % 4 === 0) {
        const dur = 3 + ((wn >>> 5) % 30) / 10;
        const begin = ((wn >>> 9) % 20) / 10;
        animate = `<animate attributeName="opacity" values="1;0.35;1" dur="${dur.toFixed(1)}s" begin="${begin.toFixed(1)}s" repeatCount="indefinite"/>`;
      }
      parts.push(
        `<rect x="${xw}" y="${yw}" width="3" height="4" fill="${fill}" opacity="${lit ? 1 : 0.7}">${animate}</rect>`,
      );
    }
  }

  // Stepped voxel block on the roof of larger towers.
  if (cell.floors >= 5 && seed % 2 === 0) {
    const yb = -h - 1;
    parts.push(
      `<polygon points="-4,${yb - 5} 0,${yb - 3} 0,${yb + 2} -4,${yb}" fill="${family.dark}"/>`,
    );
    parts.push(
      `<polygon points="0,${yb - 3} 4,${yb - 5} 4,${yb} 0,${yb + 2}" fill="${family.right}"/>`,
    );
    parts.push(
      `<polygon points="0,${yb - 7} 4,${yb - 5} 0,${yb - 3} -4,${yb - 5}" fill="${family.roof}"/>`,
    );
  }

  // Beacon on the busiest day and a few tall towers.
  const hasBeacon = isBusiest || (cell.floors >= 7 && seed % 3 === 0);
  if (hasBeacon) {
    const poleTop = -h - BODY_H - 13;
    parts.push(`<rect x="-1" y="${poleTop}" width="2" height="15" fill="${C.star}"/>`);
    const dur = 1.6 + (seed % 9) / 10;
    const begin = (seed % 7) / 10;
    parts.push(
      `<rect x="-2" y="${poleTop - 4}" width="4" height="4" fill="${C.warm}"><animate attributeName="opacity" values="1;0.15;1" dur="${dur.toFixed(1)}s" begin="${begin.toFixed(1)}s" repeatCount="indefinite"/></rect>`,
    );
    parts.push(
      `<rect x="-2" y="${poleTop - 4}" width="4" height="4" fill="${C.warm}" opacity="0.22"/>`,
    );
  }

  const tip = `${humanDate(cell.date)} \u2014 ${cell.count} contribution${cell.count === 1 ? '' : 's'}`;
  return `<g transform="translate(${x} ${y})" data-date="${esc(cell.date)}" data-count="${cell.count}" data-tip="${esc(tip)}"><title>${esc(tip)}</title>${parts.join('')}</g>`;
}

function buildTree(cell, x, y) {
  const seed = hashStr(`tree:${cell.date}`);
  const big = seed % 3 === 0;
  const size = big ? 10 : 8;
  return `<g transform="translate(${x} ${y})">
    <rect x="${-size / 2}" y="${-size - 2}" width="${size}" height="${size}" fill="${C.tree}"/>
    <rect x="${-size / 2}" y="${-size - 2}" width="2" height="2" fill="${C.treeLight}"/>
    <rect x="${-size / 2 + 2}" y="${-size - 4}" width="${size - 2}" height="2" fill="${C.tree}"/>
    <rect x="-1" y="-2" width="2" height="4" fill="${C.trunk}"/>
  </g>`;
}

export function renderCity({ days, stats, username, generatedAt = new Date() }) {
  const accent = C.accent;
  const cells = days.map((day, index) => ({
    ...day,
    col: Math.floor(index / 7),
    row: index % 7,
    floors: floorsFor(day.count),
  }));
  const last = cells.at(-1) || { col: 0, row: 0 };
  const colMax = last.col;
  const rowMax = 6;
  const maxFloors = cells.reduce((max, cell) => Math.max(max, cell.floors), 0);
  const maxHeight = maxFloors * FLOOR_H;

  const cityHeight = maxHeight + BODY_H + (colMax + rowMax) * HALF_H + HALF_H + SLAB_DEPTH;
  const topPad = Math.round(24 + Math.max(0, 574 - cityHeight) * 0.42);
  const originY = topPad + maxHeight + BODY_H;

  const project = (col, row) => ({
    x: ORIGIN_X + (col - row) * HALF_W,
    y: originY + (col + row) * HALF_H,
  });

  // Outer corners of the whole grid, used for the thick voxel base.
  const topCorner = { x: ORIGIN_X, y: originY - HALF_H };
  const rightCorner = {
    x: ORIGIN_X + colMax * HALF_W + HALF_W,
    y: originY + colMax * HALF_H,
  };
  const bottomCorner = {
    x: ORIGIN_X + (colMax - rowMax) * HALF_W,
    y: originY + (colMax + rowMax) * HALF_H + HALF_H,
  };
  const leftCorner = {
    x: ORIGIN_X - rowMax * HALF_W - HALF_W,
    y: originY + rowMax * HALF_H,
  };

  const baseSvg = `
    <polygon points="${leftCorner.x},${leftCorner.y} ${bottomCorner.x},${bottomCorner.y} ${bottomCorner.x},${bottomCorner.y + SLAB_DEPTH} ${leftCorner.x},${leftCorner.y + SLAB_DEPTH}" fill="${C.plinthLeft}"/>
    <polygon points="${bottomCorner.x},${bottomCorner.y} ${rightCorner.x},${rightCorner.y} ${rightCorner.x},${rightCorner.y + SLAB_DEPTH} ${bottomCorner.x},${bottomCorner.y + SLAB_DEPTH}" fill="${C.plinthRight}"/>
    <polygon points="${topCorner.x},${topCorner.y} ${rightCorner.x},${rightCorner.y} ${bottomCorner.x},${bottomCorner.y} ${leftCorner.x},${leftCorner.y}" fill="${C.tileB}" stroke="${C.tileLine}" stroke-width="2"/>
    <polyline points="${leftCorner.x},${leftCorner.y + SLAB_DEPTH} ${bottomCorner.x},${bottomCorner.y + SLAB_DEPTH} ${rightCorner.x},${rightCorner.y + SLAB_DEPTH}" fill="none" stroke="${C.plinthEdge}" stroke-width="3" opacity="0.7"/>
  `;

  const tileSvg = [];
  const objects = [];
  for (const cell of cells) {
    const { x, y } = project(cell.col, cell.row);
    tileSvg.push(
      `<polygon points="${x},${y - HALF_H} ${x + HALF_W},${y} ${x},${y + HALF_H} ${x - HALF_W},${y}" fill="${(cell.col + cell.row) % 2 === 0 ? C.tileA : C.tileB}"/>`,
    );
    if (cell.count > 0) {
      objects.push({ depth: cell.col + cell.row, col: cell.col, kind: 'building', cell, x, y });
    } else {
      if (cell.row >= 1 && cell.col >= 1 && cell.col <= colMax - 1 && hashStr(`tree:${cell.date}`) % 23 === 0) {
        objects.push({ depth: cell.col + cell.row, col: cell.col, kind: 'tree', cell, x, y });
      }
      tileSvg.push(
        `<rect x="${x - 1}" y="${y - 1}" width="2" height="2" fill="${C.dot}" opacity="0.5"/>`,
      );
    }
  }

  objects.sort((a, b) => a.depth - b.depth || a.col - b.col);
  const objectSvg = objects.map((object) =>
    object.kind === 'building'
      ? buildBuilding(object.cell, object.x, object.y, stats.busiest.date)
      : buildTree(object.cell, object.x, object.y),
  );

  // ---- Left-hand text block -------------------------------------------------
  const totalText = formatTotal(stats.total);
  const bigScale = Math.min(10, Math.max(5, Math.floor((250 + 10) / (totalText.length * 6))));
  const statLines = [
    [`${stats.activeDays} ACTIVE DAYS`, accent],
    [`BUSIEST ${monthName(stats.busiest.date)} ${dayOfMonth(stats.busiest.date)} (${stats.busiest.count})`, C.ink],
    [`BEST STREAK ${stats.bestStreak} DAYS`, C.ink],
  ];
  const statSvg = statLines
    .map(([text, fill], index) => pixelText(text, 56, 286 + index * 26, { scale: 2, fill }))
    .join('');

  const legendColors = ['#1b1750', '#3b2f9e', '#6a4be0', '#ff7ac8', '#ffe08a'];
  const legend = `
    ${pixelText('LESS', 56, 566, { scale: 1, fill: C.dim })}
    ${legendColors
      .map((color, index) => `<rect x="${92 + index * 15}" y="562" width="12" height="12" fill="${color}"/>`)
      .join('')}
    ${pixelText('MORE', 92 + legendColors.length * 15 + 4, 566, { scale: 1, fill: C.dim })}
  `;

  const userLabel = truncateAscii(`DATA @${username} - UPDATED ${updateLabel(generatedAt)}`, 40);
  const stars = [
    [712, 36, 2, 0.4, 3.1],
    [766, 78, 2, 1.2, 2.6],
    [836, 52, 2, 0.7, 3.4],
    [884, 38, 3, 2.0, 3.6],
    [948, 92, 2, 0.9, 2.9],
    [1006, 60, 2, 1.5, 3.8],
    [1080, 44, 2, 1.7, 3.3],
    [1136, 104, 3, 0.2, 2.4],
    [636, 88, 2, 2.4, 3.2],
    [1168, 58, 2, 1.0, 2.8],
  ];
  const starSvg = stars
    .map(
      ([x, y, size, begin, dur]) =>
        `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${C.star}" opacity="0.7"><animate attributeName="opacity" values="0.8;0.15;0.8" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></rect>`,
    )
    .join('');

  const titleId = 'cityTitle';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${titleId} cityDesc">
  <title id="${titleId}">The city I built this year: ${esc(totalText)} contributions</title>
  <desc id="cityDesc">An isometric pixel-art city at night. Every building is one day of GitHub contributions. Taller buildings mean more contributions. ${esc(stats.total)} contributions on ${esc(stats.activeDays)} active days. Busiest day: ${esc(stats.busiest.date)} with ${esc(stats.busiest.count)} contributions.</desc>
  <defs>
    <linearGradient id="cityBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.bgA}"/>
      <stop offset="0.55" stop-color="#1d1550"/>
      <stop offset="1" stop-color="${C.bgB}"/>
    </linearGradient>
    <linearGradient id="cityFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.05"/>
      <stop offset="0.45" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="cityGlow" cx="0.62" cy="0.72" r="0.6">
      <stop offset="0" stop-color="#ff7ac8" stop-opacity="0.16"/>
      <stop offset="0.55" stop-color="#6a4be0" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <pattern id="cityDots" width="32" height="32" patternUnits="userSpaceOnUse">
      <rect x="0" y="0" width="2" height="2" fill="${C.dot}" opacity="0.28"/>
      <rect x="16" y="16" width="1" height="1" fill="${C.dot}" opacity="0.2"/>
    </pattern>
  </defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="24" fill="url(#cityBg)" stroke="${C.border}" stroke-width="2"/>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="24" fill="url(#cityGlow)"/>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="24" fill="url(#cityDots)"/>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="24" fill="url(#cityFade)"/>
  ${starSvg}
  <g opacity="0.6">
    <animateTransform attributeName="transform" type="translate" values="0 0;22 0;0 0" dur="24s" repeatCount="indefinite"/>
    <rect x="806" y="126" width="54" height="6" fill="${C.cloud}" opacity="0.1"/>
    <rect x="820" y="120" width="30" height="6" fill="${C.cloud}" opacity="0.1"/>
    <rect x="1064" y="170" width="42" height="6" fill="${C.cloud}" opacity="0.09"/>
    <rect x="1076" y="164" width="22" height="6" fill="${C.cloud}" opacity="0.09"/>
  </g>

  <!-- heading and statistics -->
  ${pixelText('CONTRIBUTION CITY', 56, 92, { scale: 2, fill: C.muted })}
  ${pixelText('THE CITY I BUILT', 56, 118, { scale: 1, fill: C.dim })}
  ${pixelText(totalText, 56, 132, { scale: bigScale, fill: C.ink })}
  ${pixelText('CONTRIBUTIONS', 56, 228, { scale: 2, fill: accent })}
  ${pixelText('LAST 12 MONTHS', 56, 252, { scale: 2, fill: C.muted })}
  <rect x="56" y="270" width="230" height="2" fill="${C.border}"/>
  <rect x="56" y="270" width="44" height="2" fill="${accent}"/>
  ${statSvg}
  ${legend}

  <!-- voxel city -->
  <g shape-rendering="geometricPrecision">
    ${baseSvg}
    <g shape-rendering="crispEdges">
      ${tileSvg.join('')}
    </g>
    ${objectSvg.join('\n    ')}
  </g>

  ${pixelText(userLabel, 1152, 592, { scale: 1, fill: C.dim, anchor: 'end' })}
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="24" fill="none" stroke="#5a49b8" stroke-width="1.5" opacity="0.6"/>
</svg>
`;
}
