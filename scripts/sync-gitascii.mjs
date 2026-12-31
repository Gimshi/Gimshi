#!/usr/bin/env node
// Fetch the rendered GitAscii Wrapped SVG and update profiles/default/{dark,light}.svg
// only when the actual rendered content changes (ignoring dynamic widget timestamps).

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const URL =
  process.env.GITASCII_URL ||
  'https://gitascii.com/api/Gimshi?preset=1&template=wrapped';
const OUT_DIR = process.env.GITASCII_OUT_DIR || 'profiles/default';
const MIN_BYTES = 20_000;

function normalizeSvg(svg) {
  return svg
    .replace(/widget_\d+_/g, 'widget_ID_')
    .replace(/widget-widget_\d+_/g, 'widget-widget_ID_')
    .trim();
}

function isValidWrappedSvg(svg) {
  if (!svg || svg.length < MIN_BYTES) return false;
  if (!svg.includes('<svg') || !svg.includes('</svg>')) return false;
  if (!svg.includes('GITHUB / WRAPPED') && !svg.includes('RECEIPTIFY')) return false;
  return true;
}

async function main() {
  console.log(`Fetching ${URL} ...`);
  const response = await fetch(URL, {
    headers: { 'User-Agent': 'gitascii-smart-sync' },
  });
  if (!response.ok) {
    throw new Error(`GitAscii API returned HTTP ${response.status}`);
  }

  const nextSvg = await response.text();
  if (!isValidWrappedSvg(nextSvg)) {
    throw new Error(
      `Fetched content (${nextSvg.length} bytes) does not look like a full rendered GitAscii Wrapped SVG; skipping update.`,
    );
  }

  const nextNorm = normalizeSvg(nextSvg);
  await mkdir(OUT_DIR, { recursive: true });

  const targets = ['dark.svg', 'light.svg'];
  let changed = false;

  for (const name of targets) {
    const filePath = path.join(OUT_DIR, name);
    let currentSvg = '';
    try {
      currentSvg = await readFile(filePath, 'utf8');
    } catch {
      currentSvg = '';
    }

    if (normalizeSvg(currentSvg) !== nextNorm) {
      await writeFile(filePath, nextSvg, 'utf8');
      console.log(`Updated ${filePath} (${nextSvg.length} bytes)`);
      changed = true;
    } else {
      console.log(`No content change for ${filePath}`);
    }
  }

  if (!changed) {
    console.log('GitAscii SVGs are already up to date (ignoring dynamic widget IDs).');
  }
}

main().catch((error) => {
  console.error(`Smart GitAscii sync failed: ${error.message}`);
  process.exit(1);
});
