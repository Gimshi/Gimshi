// Animated pixel-art studio banner. All motion uses SMIL so it works inside an
// <img> tag on GitHub, where scripts are not allowed.

import {
  esc,
  hashStr,
  mix,
  pixelText,
  pixelWidth,
  rng,
  truncateAscii,
} from './theme.mjs';

const W = 1200;
const H = 620;

function rect(x, y, w, h, fill, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
}

function starDot(x, y, size, fill, delay, dur, min = 0.15) {
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${fill}"><animate attributeName="opacity" values="1;${min};1" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></rect>`;
}

function pixelDisc(cx, cy, radius, cell, fill, opacity = 1) {
  let d = '';
  const cells = Math.ceil(radius / cell);
  for (let gy = -cells; gy <= cells; gy++) {
    for (let gx = -cells; gx <= cells; gx++) {
      const px = gx * cell + cell / 2;
      const py = gy * cell + cell / 2;
      if (px * px + py * py <= radius * radius) {
        const x = cx + gx * cell - cell / 2;
        const y = cy + gy * cell - cell / 2;
        d += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
      }
    }
  }
  return `<path d="${d}" fill="${fill}" opacity="${opacity}" shape-rendering="crispEdges"/>`;
}

function buildWindow() {
  const stars = [
    [92, 96, 3, 0.4, 2.8],
    [126, 132, 2, 1.3, 3.4],
    [165, 96, 2, 2.2, 2.6],
    [198, 130, 3, 0.8, 3.8],
    [248, 100, 2, 1.7, 3.0],
    [300, 148, 2, 0.2, 2.4],
    [356, 104, 3, 2.6, 3.6],
    [346, 232, 2, 1.1, 3.1],
    [270, 262, 3, 1.9, 2.9],
    [108, 214, 2, 0.6, 3.3],
    [160, 276, 2, 2.9, 2.5],
    [372, 276, 2, 1.5, 3.7],
  ];
  const starSvg = stars.map(([x, y, size, delay, dur]) => starDot(x, y, size, '#e9f4ff', delay, dur)).join('');

  // Distant pixel skyline along the bottom of the window.
  let skyline = '';
  const rr = rng('window-skyline');
  for (let i = 0; i < 24; i++) {
    const bw = 10 + Math.floor(rr() * 8);
    const bh = 10 + Math.floor(rr() * 46);
    const x = 68 + i * 14;
    const y = 302 - bh;
    skyline += rect(x, y, bw, bh, i % 2 ? '#081424' : '#0b1a2c');
    if (rr() > 0.45) {
      skyline += rect(x + 3, y + 6, 2, 3, '#ffd166', 'opacity="0.75"');
      if (bh > 26) skyline += rect(x + 3, y + 16, 2, 3, '#6ff2d6', 'opacity="0.55"');
    }
  }

  return `
  <!-- window -->
  ${rect(56, 64, 344, 252, '#4e3324')}
  ${rect(56, 64, 344, 252, 'none', 'stroke="#1a130f" stroke-width="4"')}
  ${rect(70, 78, 316, 224, 'url(#windowSky)')}
  <g clip-path="url(#windowClip)">
    ${starSvg}
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0;10 0;0 0" dur="18s" repeatCount="indefinite"/>
      ${rect(100, 168, 74, 12, '#284764', 'opacity="0.85"')}
      ${rect(114, 160, 46, 10, '#315575', 'opacity="0.85"')}
      ${rect(236, 208, 84, 12, '#24425e', 'opacity="0.8"')}
      ${rect(254, 200, 48, 10, '#2e5272', 'opacity="0.8"')}
    </g>
    ${pixelDisc(334, 116, 21, 4, '#f2e7c9')}
    ${pixelDisc(328, 110, 4, 4, '#d8c9a5')}
    ${pixelDisc(342, 122, 4, 4, '#d8c9a5')}
    ${pixelDisc(336, 98, 3, 4, '#f8f0dc', 0.7)}
    ${skyline}
  </g>
  ${rect(222, 78, 12, 224, '#4e3324')}
  ${rect(70, 182, 316, 12, '#4e3324')}
  ${rect(74, 82, 300, 3, '#6b4833', 'opacity="0.7"')}
  ${rect(70, 78, 316, 224, 'none', 'stroke="#0c0a08" stroke-width="4"')}
  <!-- sill -->
  ${rect(40, 316, 392, 18, '#4e3324')}
  ${rect(40, 316, 392, 4, '#8a5c3d')}
  ${rect(40, 329, 392, 5, '#2f1d14')}
  ${rect(56, 334, 16, 10, '#3f281c')}
  ${rect(400, 334, 16, 10, '#3f281c')}
  `;
}

function buildPlant() {
  const leafGroup = `
    ${rect(103, 238, 5, 36, '#2c7650')}
    ${rect(74, 250, 26, 14, '#3fa66a')}
    ${rect(78, 244, 22, 8, '#4fbd7b')}
    ${rect(82, 228, 24, 16, '#3fa66a')}
    ${rect(86, 222, 14, 8, '#6fdf9a')}
    ${rect(108, 238, 24, 14, '#338a5d')}
    ${rect(106, 228, 22, 12, '#45b076')}
    ${rect(108, 214, 22, 16, '#3fa66a')}
    ${rect(112, 208, 13, 8, '#6fdf9a')}
    ${rect(95, 204, 20, 16, '#45b076')}
    ${rect(99, 198, 11, 8, '#7ae7a2')}
  `;
  return `
  <!-- plant on the sill -->
  <g>
    <animateTransform attributeName="transform" type="rotate" values="-1.4 104 272;1.4 104 272;-1.4 104 272" dur="5.5s" repeatCount="indefinite"/>
    ${leafGroup}
  </g>
  ${rect(80, 266, 56, 10, '#c7794f')}
  ${rect(86, 276, 44, 40, '#a85a3d')}
  ${rect(86, 276, 5, 40, '#cf8156')}
  ${rect(122, 276, 8, 40, '#86422e')}
  ${rect(92, 282, 12, 3, '#bd6c4a')}
  ${rect(86, 308, 44, 8, '#86422e')}
  `;
}

function buildSign(name) {
  const clean = truncateAscii(name || 'YOUR NAME', 26);
  const maxTextWidth = 500;
  const scale = Math.max(2, Math.min(5, Math.floor((maxTextWidth + 5) / (clean.length * 6))));
  const textW = pixelWidth(clean, scale);
  const signW = textW + 68;
  const signH = Math.max(62, 7 * scale + 28);
  const x = Math.round(700 - signW / 2);
  const y = 40;
  const textY = Math.round(y + (signH - 7 * scale) / 2);
  return `
  <!-- studio sign -->
  ${rect(x + 7, y + 7, signW, signH, '#03100f', 'opacity="0.55"')}
  ${rect(x, y, signW, signH, '#1a1512')}
  ${rect(x + 4, y + 4, signW - 8, signH - 8, '#efe6d2')}
  ${rect(x + 4, y + 4, signW - 8, 3, '#fffaf0')}
  ${rect(x + 4, y + signH - 7, signW - 8, 3, '#c7baa2')}
  ${pixelText(clean, 700, textY, { scale, fill: '#1b1a18', anchor: 'middle' })}
  ${rect(x + 11, y + 11, 4, 4, '#8f836e')}
  ${rect(x + signW - 15, y + 11, 4, 4, '#8f836e')}
  ${rect(x + 11, y + signH - 15, 4, 4, '#8f836e')}
  ${rect(x + signW - 15, y + signH - 15, 4, 4, '#8f836e')}
  `;
}

function buildClock() {
  const cx = 1060;
  const cy = 82;
  return `
  <!-- wall clock -->
  ${pixelDisc(cx, cy, 40, 4, '#03100f', 0.45)}
  <circle cx="${cx}" cy="${cy}" r="35" fill="#1a1512"/>
  <circle cx="${cx}" cy="${cy}" r="30" fill="#efe6d2"/>
  <circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#c7baa2" stroke-width="3"/>
  ${rect(cx - 2, cy - 27, 4, 6, '#2a241d')}
  ${rect(cx + 21, cy - 2, 6, 4, '#2a241d')}
  ${rect(cx - 2, cy + 21, 4, 6, '#2a241d')}
  ${rect(cx - 27, cy - 2, 6, 4, '#2a241d')}
  <g transform="rotate(260 ${cx} ${cy})">${rect(cx - 3, cy - 17, 6, 20, '#2a241d')}</g>
  <g transform="rotate(240 ${cx} ${cy})">${rect(cx - 2, cy - 25, 4, 28, '#2a241d')}</g>
  <g>
    <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="60s" repeatCount="indefinite"/>
    ${rect(cx - 1, cy - 27, 2, 32, '#d95745')}
  </g>
  ${rect(cx - 4, cy - 4, 8, 8, '#efe6d2')}
  ${rect(cx - 2, cy - 2, 4, 4, '#1a1512')}
  `;
}

function buildShelf(languages) {
  const palette = [
    '#f08a3c',
    '#4f8cff',
    '#f2d14c',
    '#e05b4c',
    '#6ff2d6',
  ];
  const books = languages.slice(0, 5);
  const widths = [14, 12, 15, 11, 13];
  const heights = [54, 62, 46, 58, 50];
  let x = 998;
  let bookSvg = '';
  books.forEach((language, index) => {
    const base = language.color || palette[index % palette.length];
    const fill = mix(base, '#13242c', 0.18);
    const light = mix(fill, '#ffffff', 0.32);
    const dark = mix(fill, '#000000', 0.3);
    const w = widths[index % widths.length];
    const h = heights[index % heights.length];
    const y = 162 - h;
    bookSvg += `<g><title>${esc(language.name)}</title>
      ${rect(x, y, w, h, fill)}
      ${rect(x, y, 3, h, light)}
      ${rect(x + w - 3, y, 3, h, dark)}
      ${rect(x + 3, y + 8, w - 6, 5, '#f7efdd', 'opacity="0.85"')}
      ${rect(x + 3, y + 20, w - 6, 2, dark, 'opacity="0.7"')}
      ${rect(x + 3, y + h - 8, w - 6, 2, dark, 'opacity="0.7"')}
    </g>`;
    x += w + 2;
  });

  // Trailing plant on the top shelf.
  const vine = `
    ${rect(1104, 136, 34, 26, '#a85a3d')}
    ${rect(1104, 136, 34, 6, '#c7794f')}
    ${rect(1104, 158, 34, 4, '#86422e')}
    ${rect(1116, 124, 4, 14, '#2c7650')}
    ${rect(1100, 116, 16, 10, '#45b076')}
    ${rect(1120, 112, 16, 12, '#3fa66a')}
    ${rect(1108, 108, 12, 8, '#6fdf9a')}
    ${rect(1132, 138, 12, 5, '#3fa66a')}
    ${rect(1140, 143, 4, 20, '#2c7650')}
    ${rect(1132, 160, 14, 8, '#45b076')}
  `;

  return `
  <!-- shelves -->
  ${rect(986, 162, 172, 10, '#6b452f')}
  ${rect(986, 162, 172, 3, '#8a5c3d')}
  ${rect(986, 170, 172, 3, '#3f271b')}
  ${rect(1000, 172, 26, 6, '#3b271c')}
  ${rect(1006, 178, 14, 6, '#3b271c')}
  ${rect(1118, 172, 26, 6, '#3b271c')}
  ${rect(1124, 178, 14, 6, '#3b271c')}
  ${bookSvg}
  ${vine}
  ${rect(986, 246, 172, 10, '#6b452f')}
  ${rect(986, 246, 172, 3, '#8a5c3d')}
  ${rect(986, 254, 172, 3, '#3f271b')}
  ${rect(1000, 256, 26, 6, '#3b271c')}
  ${rect(1006, 262, 14, 6, '#3b271c')}
  ${rect(1118, 256, 26, 6, '#3b271c')}
  ${rect(1124, 262, 14, 6, '#3b271c')}
  <!-- trophy -->
  ${rect(1024, 238, 28, 8, '#3a2a1a')}
  ${rect(1032, 224, 12, 14, '#d9a441')}
  ${rect(1018, 196, 40, 12, '#f0c04a')}
  ${rect(1022, 208, 32, 12, '#f0c04a')}
  ${rect(1026, 220, 24, 6, '#e0ad3c')}
  ${rect(1022, 198, 5, 20, '#ffe08a')}
  ${rect(1010, 200, 8, 6, '#e0ad3c')}
  ${rect(1010, 206, 8, 6, '#e0ad3c')}
  ${rect(1058, 200, 8, 6, '#e0ad3c')}
  ${rect(1058, 206, 8, 6, '#e0ad3c')}
  ${rect(1032, 200, 3, 3, '#8a641f')}
  ${pixelText('*', 1035, 202, { scale: 1, fill: '#7a561b' })}
  ${rect(1076, 232, 52, 7, '#e05b4c')}
  ${rect(1076, 232, 52, 2, '#f58a7c')}
  ${rect(1080, 225, 44, 7, '#4f8cff')}
  ${rect(1080, 225, 44, 2, '#8eb5ff')}
  ${rect(1084, 240, 44, 6, '#efe6d2')}
  ${rect(1084, 240, 44, 2, '#ffffff')}
  `;
}

function buildWallFrame() {
  let art = '';
  art += rect(1030, 314, 92, 60, '#102b3b');
  art += rect(1098, 322, 8, 8, '#ffd166');
  art += rect(1098, 330, 8, 2, '#fff0bd');
  // Two blocky mountains built from stacked rows.
  const mountain = (centerX, peakY, baseY, half, fill, light) => {
    let out = '';
    for (let y = peakY; y < baseY; y += 3) {
      const fraction = (y - peakY) / (baseY - peakY);
      const w = Math.max(6, Math.round((half * 2 * (fraction + 0.15)) / 6) * 6);
      out += rect(Math.round(centerX - w / 2), y, w, 3, fill);
      if (fraction < 0.32) out += rect(Math.round(centerX - w / 2) + 2, y, 4, 3, light);
    }
    return out;
  };
  art += mountain(1058, 340, 374, 26, '#1d6b67', '#8ff6de');
  art += mountain(1094, 350, 374, 24, '#155753', '#5ed8c2');
  art += rect(1030, 370, 92, 4, '#0c3d3b');
  art += '<g><animate attributeName="opacity" values="1;0.25;1" dur="3.2s" repeatCount="indefinite"/>' + rect(1040, 324, 3, 3, '#e9f4ff') + '</g>';

  return `
  <!-- framed pixel landscape -->
  ${rect(1022, 306, 114, 86, '#03100f', 'opacity="0.5"')}
  ${rect(1016, 300, 114, 86, '#1a1512')}
  ${rect(1022, 306, 102, 74, '#5a3c2a')}
  ${rect(1022, 306, 102, 3, '#7a5438')}
  ${rect(1030, 314, 92, 60, '#efe6d2')}
  <g clip-path="url(#frameClip)">${art}</g>
  ${rect(1026, 381, 5, 5, '#c7baa2')}
  ${rect(1115, 381, 5, 5, '#c7baa2')}
  ${rect(1112, 309, 5, 5, '#c7baa2')}
  `;
}

function buildMonitor(commits) {
  const screen = { x: 572, y: 162, w: 296, h: 202 };
  const content = { x: 572, y: 194, w: 296, h: 164 };
  const source = (commits || []).slice(0, 8);
  const lines = [];
  if (source.length === 0) {
    source.push({ repo: 'PROFILE', message: 'Hello from the pixel studio' });
  }
  for (const commit of source) {
    const repo = truncateAscii(String(commit.repo || 'REPO').replace(/[^A-Za-z0-9]/g, ''), 7) || 'REPO';
    const room = Math.max(6, 24 - repo.length - 2);
    const message = truncateAscii(commit.message || 'Update files', room);
    lines.push({ repo, message });
  }
  while (lines.length < 6) lines.push(...lines.slice(0, 6 - lines.length));
  const count = lines.length;
  const lineH = 22;
  const startY = 196;
  const duration = count * 3.4;
  const buildLine = (line, index) => {
    const y = startY + index * lineH;
    const repoText = `${line.repo}:`;
    const msgX = 582 + repoText.length * 12;
    return `${pixelText(repoText, 582, y, { scale: 2, fill: '#6ff2d6' })}${pixelText(line.message, msgX, y, { scale: 2, fill: '#b9f5e6' })}`;
  };
  const scrollLines = [...lines, ...lines].map(buildLine).join('');

  const scanlines = [];
  for (let y = content.y + 3; y < content.y + content.h; y += 6) {
    scanlines.push(rect(content.x, y, content.w, 1, '#000000', 'opacity="0.16"'));
  }

  let steam = '';
  for (let i = 0; i < 3; i++) {
    const sx = 907 + i * 8;
    steam += `<g opacity="0"><animate attributeName="opacity" values="0;0.65;0" dur="${3.2 + i * 0.4}s" begin="${i * 0.9}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${i % 2 ? 3 : -3} -16" dur="${3.2 + i * 0.4}s" begin="${i * 0.9}s" repeatCount="indefinite"/>${rect(sx, 360, 3, 3, '#d8e8e3')}</g>`;
  }

  return `
  <!-- lamp light cone (behind monitor and keyboard) -->
  <polygon points="444,306 520,306 800,402 560,402" fill="#ffe08a" opacity="0.08">
    <animate attributeName="opacity" values="0.06;0.11;0.06" dur="4.5s" repeatCount="indefinite"/>
  </polygon>
  <!-- lamp -->
  ${rect(438, 402, 72, 14, '#262421')}
  ${rect(438, 402, 72, 4, '#3d3a35')}
  ${rect(468, 288, 12, 118, '#3a3833')}
  ${rect(468, 288, 4, 118, '#58544c')}
  ${rect(460, 282, 28, 10, '#262421')}
  ${rect(462, 252, 40, 8, '#f0c04a')}
  ${rect(452, 260, 60, 8, '#f0c04a')}
  ${rect(444, 268, 76, 8, '#f0c04a')}
  ${rect(436, 276, 92, 8, '#f0c04a')}
  ${rect(430, 284, 104, 10, '#e0ad3c')}
  ${rect(436, 294, 92, 8, '#c99a33')}
  ${rect(444, 302, 76, 5, '#fff3c4')}
  ${rect(466, 254, 6, 46, '#ffe08a', 'opacity="0.8"')}
  <!-- keyboard -->
  ${rect(594, 402, 212, 24, '#201d1b')}
  ${rect(594, 402, 212, 3, '#3a3632')}
  ${rect(602, 406, 196, 16, '#2b2825')}
  ${Array.from({ length: 14 }, (_, i) => rect(605 + i * 14, 407, 10, 4, '#56514b')).join('')}
  ${Array.from({ length: 14 }, (_, i) => rect(605 + i * 14, 412, 10, 4, '#4a4640')).join('')}
  ${Array.from({ length: 8 }, (_, i) => rect(605 + i * 14, 417, 10, 4, '#4a4640')).join('')}
  ${rect(720, 417, 64, 4, '#4a4640')}
  <!-- keyboard cable to monitor -->
  <path d="M746 402 C760 394 774 392 780 398" fill="none" stroke="#151312" stroke-width="3"/>
  <!-- mug -->
  ${rect(900, 374, 32, 28, '#efe6d2')}
  ${rect(900, 374, 32, 5, '#5a3828')}
  ${rect(900, 374, 5, 28, '#fffaf0')}
  ${rect(928, 381, 12, 4, '#efe6d2')}
  ${rect(936, 385, 5, 10, '#efe6d2')}
  ${rect(928, 395, 12, 4, '#efe6d2')}
  ${rect(900, 399, 32, 3, '#b9ae9a')}
  ${steam}
  <!-- monitor stand -->
  ${rect(664, 408, 112, 10, '#262421')}
  ${rect(664, 408, 112, 3, '#3d3a35')}
  ${rect(702, 392, 36, 18, '#302e2a')}
  ${rect(702, 392, 6, 18, '#4a4741')}
  <!-- monitor body -->
  ${rect(556, 146, 328, 246, '#2a2925')}
  ${rect(556, 146, 328, 246, 'none', 'stroke="#12100d" stroke-width="4"')}
  ${rect(564, 154, 312, 4, '#3d3b35')}
  ${rect(563, 152, 4, 226, '#3b3933')}
  ${rect(564, 374, 4, 12, '#1c1b18')}
  ${rect(872, 154, 4, 230, '#1a1916')}
  ${rect(564, 378, 312, 6, '#1e1c19')}
  <!-- screen -->
  ${rect(572, 162, 296, 202, '#06120f')}
  ${rect(572, 162, 296, 202, 'none', 'stroke="#0b0908" stroke-width="4"')}
  ${rect(576, 166, 288, 194, 'none', 'stroke="#123a31" stroke-width="2"')}
  ${pixelText('LATEST COMMITS', 582, 170, { scale: 2, fill: '#dffcf4' })}
  <rect x="816" y="174" width="6" height="6" fill="#e05b4c"><animate attributeName="opacity" values="1;0.15;1" dur="1.8s" repeatCount="indefinite"/></rect>
  ${pixelText('LIVE', 830, 172, { scale: 1, fill: '#79c9bd' })}
  ${rect(582, 189, 276, 2, '#1a4b40')}
  <g clip-path="url(#screenContentClip)">
    <g>
      <animateTransform attributeName="transform" type="translate" from="0 0" to="0 ${-count * lineH}" dur="${duration}s" repeatCount="indefinite"/>
      ${scrollLines}
    </g>
  </g>
  ${scanlines.join('')}
  ${rect(574, 164, 38, 3, '#ffffff', 'opacity="0.10"')}
  <!-- bezel details -->
  ${pixelText('GIMSHI-OS', 582, 372, { scale: 1, fill: '#6a665b' })}
  ${rect(822, 369, 24, 2, '#1a1916')}
  ${rect(822, 373, 24, 2, '#1a1916')}
  <rect x="846" y="372" width="8" height="8" fill="#6ff2d6"><animate attributeName="opacity" values="1;0.25;1" dur="2.4s" repeatCount="indefinite"/></rect>
  `;
}

function buildDesk() {
  return `
  <!-- rug -->
  ${rect(552, 548, 408, 62, '#0d3332')}
  ${rect(552, 548, 408, 4, '#1c5b55')}
  ${rect(552, 606, 408, 4, '#092423')}
  ${rect(566, 562, 380, 34, 'none', 'stroke="#16504b" stroke-width="4"')}
  ${Array.from({ length: 9 }, (_, i) => rect(596 + i * 40, 576, 12, 6, '#124743')).join('')}
  ${Array.from({ length: 8 }, (_, i) => rect(616 + i * 40, 570, 6, 4, '#1a5a54')).join('')}
  <!-- desk legs -->
  ${rect(394, 426, 18, 170, '#5c3a27')}
  ${rect(394, 426, 5, 170, '#7a5035')}
  ${rect(934, 426, 18, 170, '#5c3a27')}
  ${rect(934, 426, 5, 170, '#7a5035')}
  <!-- drawer unit -->
  ${rect(838, 426, 110, 92, '#6b452f')}
  ${rect(838, 426, 110, 4, '#3f271b')}
  ${rect(844, 432, 98, 38, '#7a5035', 'stroke="#3f271b" stroke-width="2"')}
  ${rect(882, 449, 22, 4, '#d9a441')}
  ${rect(844, 474, 98, 38, '#7a5035', 'stroke="#3f271b" stroke-width="2"')}
  ${rect(882, 491, 22, 4, '#d9a441')}
  <!-- desk top -->
  ${rect(380, 402, 586, 24, '#7a5035')}
  ${rect(380, 402, 586, 4, '#a06a45')}
  ${rect(380, 422, 586, 4, '#4a2e20')}
  ${rect(398, 410, 44, 2, '#8f5f3e')}
  ${rect(870, 414, 72, 2, '#8f5f3e')}
  <!-- books on the desk -->
  ${rect(386, 396, 44, 6, '#e05b4c')}
  ${rect(386, 396, 44, 2, '#f58a7c')}
  ${rect(390, 390, 40, 6, '#4f8cff')}
  ${rect(390, 390, 40, 2, '#8eb5ff')}
  ${rect(386, 384, 38, 6, '#f0c04a')}
  ${rect(386, 384, 38, 2, '#ffe08a')}
  `;
}

function buildChair() {
  return `
  <!-- chair -->
  ${rect(660, 432, 88, 56, '#2b3238')}
  ${rect(660, 432, 88, 6, '#3d474f')}
  ${rect(666, 440, 8, 40, '#3a444c')}
  ${rect(646, 464, 24, 14, '#323b42')}
  ${rect(738, 464, 24, 14, '#323b42')}
  ${rect(652, 478, 8, 12, '#1c2227')}
  ${rect(748, 478, 8, 12, '#1c2227')}
  ${rect(640, 486, 128, 20, '#323b42')}
  ${rect(640, 486, 128, 5, '#46515a')}
  ${rect(640, 502, 128, 4, '#1c2227')}
  ${rect(696, 506, 16, 64, '#1c2227')}
  ${rect(698, 508, 4, 60, '#323b42')}
  ${rect(644, 570, 120, 10, '#1c2227')}
  ${rect(644, 570, 120, 3, '#323b42')}
  ${rect(636, 580, 14, 10, '#12171a')}
  ${rect(700, 582, 8, 10, '#12171a')}
  ${rect(758, 580, 14, 10, '#12171a')}
  `;
}

function buildCat() {
  const cat = `
    ${rect(1024, 560, 84, 24, '#e39a45')}
    ${rect(1020, 568, 92, 16, '#e39a45')}
    ${rect(1024, 578, 82, 6, '#b36a2e')}
    ${rect(1038, 560, 10, 8, '#f3b866')}
    ${rect(1064, 560, 10, 8, '#f3b866')}
    ${rect(1002, 548, 28, 24, '#e39a45')}
    ${rect(1002, 538, 8, 12, '#e39a45')}
    ${rect(1022, 538, 8, 12, '#e39a45')}
    ${rect(1004, 540, 4, 6, '#f3b866')}
    ${rect(1024, 540, 4, 6, '#f3b866')}
    ${rect(1008, 556, 7, 2, '#5b3020')}
    ${rect(1018, 556, 7, 2, '#5b3020')}
    ${rect(1007, 560, 18, 9, '#f3b866')}
    ${rect(1013, 561, 5, 3, '#8b432c')}
    ${rect(1004, 580, 20, 8, '#f3b866')}
    ${rect(1028, 580, 20, 8, '#f3b866')}
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-5 1104 574;9 1104 574;-5 1104 574" dur="2.8s" repeatCount="indefinite"/>
      ${rect(1104, 568, 26, 8, '#e39a45')}
      ${rect(1128, 568, 8, 8, '#f3b866')}
    </g>
  `;
  const zzz = (x, y, size, dur, begin) =>
    `<g opacity="0"><animate attributeName="opacity" values="0;0.85;0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;-4 -12" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>${pixelText('Z', x, y, { scale: size, fill: '#8fd8cc' })}</g>`;
  return `
  <!-- sleeping cat -->
  <g>
    <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="3.8s" repeatCount="indefinite"/>
    ${cat}
  </g>
  ${zzz(1032, 520, 1, 4, 0)}
  ${zzz(1048, 506, 2, 4, 1.4)}
  `;
}

export function renderBanner({ name, commits, languages }) {
  const layers = [];

  // Wall and floor.
  layers.push(rect(0, 0, W, 466, 'url(#wallGradient)'));
  for (let x = 20; x < W; x += 58) {
    layers.push(rect(x, 0, 22, 466, '#0b2022', 'opacity="0.7"'));
  }
  const wr = rng('wall-dots');
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(wr() * 58) * 20 + 4;
    const y = 12 + Math.floor(wr() * 21) * 20;
    layers.push(rect(x, y, 2, 2, wr() > 0.5 ? '#123034' : '#102a2d', 'opacity="0.7"'));
  }
  layers.push(rect(0, 466, W, 20, '#131a19'));
  layers.push(rect(0, 466, W, 3, '#1f2c29'));
  layers.push(rect(0, 486, W, 134, 'url(#floorGradient)'));
  for (let y = 512; y < H; y += 24) {
    layers.push(rect(0, y, W, 2, '#2a1a14', 'opacity="0.8"'));
  }
  const fr = rng('floor-seams');
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const x = Math.floor(fr() * W);
      layers.push(rect(x, 488 + row * 24, 3, 22, '#2d1c15', 'opacity="0.7"'));
    }
  }
  for (let i = 0; i < 14; i++) {
    layers.push(rect(Math.floor(fr() * W), 492 + Math.floor(fr() * 5) * 24, 26 + Math.floor(fr() * 30), 2, '#4a3025', 'opacity="0.7"'));
  }

  layers.push(buildWindow());
  layers.push(buildPlant());
  layers.push(buildSign(name));
  layers.push(buildClock());
  layers.push(buildShelf(languages));
  layers.push(buildWallFrame());
  layers.push(buildDesk());
  layers.push(buildMonitor(commits));
  layers.push(buildChair());
  layers.push(buildCat());

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="studioTitle studioDesc">
  <title id="studioTitle">${esc(name)}'s pixel art studio</title>
  <desc id="studioDesc">A dark pixel-art room with a window, a desk lamp, a monitor that scrolls latest commits, a shelf of language books, and a sleeping cat.</desc>
  <defs>
    <clipPath id="frame"><rect x="0" y="0" width="${W}" height="${H}" rx="24"/></clipPath>
    <clipPath id="windowClip"><rect x="70" y="78" width="316" height="224"/></clipPath>
    <clipPath id="frameClip"><rect x="1030" y="314" width="92" height="60"/></clipPath>
    <clipPath id="screenContentClip"><rect x="572" y="194" width="296" height="164"/></clipPath>
    <linearGradient id="wallGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0d2426"/>
      <stop offset="1" stop-color="#071719"/>
    </linearGradient>
    <linearGradient id="floorGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a2f22"/>
      <stop offset="1" stop-color="#2b1a14"/>
    </linearGradient>
    <linearGradient id="windowSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#07162f"/>
      <stop offset="0.65" stop-color="#12365c"/>
      <stop offset="1" stop-color="#1a4b6c"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#frame)">
    ${layers.join('\n    ')}
  </g>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="22" fill="none" stroke="#173b3c" stroke-width="4"/>
</svg>
`;
}
