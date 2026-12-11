import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getRelativeLuminance,
  getContrastRatio,
  getAccessibleForeground,
  SEMANTIC_COLOR_TOKENS,
  LIGHT_LOG_SURFACES,
  DARK_LOG_SURFACES,
} from '../gameConfig/colorTokens.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const constantsPath = path.resolve(__dirname, '../gameConfig/constants.ts');

function parseAvailableColors() {
  const source = fs.readFileSync(constantsPath, 'utf8');
  const match = source.match(/export const AVAILABLE_COLORS[^=]*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, 'AVAILABLE_COLORS declaration should exist in gameConfig/constants.ts');

  const entries = [];
  const rowRegex =
    /\{\s*id:\s*'([^']+)'\s*,\s*teamName:\s*'([^']+)'\s*,\s*tailwind:\s*'([^']+)'\s*,\s*border:\s*'([^']+)'\s*,\s*hex:\s*'([^']+)'\s*,\s*borderHex:\s*'([^']+)'\s*,\s*textLight:\s*'([^']+)'\s*,\s*textDark:\s*'([^']+)'\s*\}/g;

  let row;
  while ((row = rowRegex.exec(match[1])) !== null) {
    entries.push({
      id: row[1],
      teamName: row[2],
      tailwind: row[3],
      border: row[4],
      hex: row[5],
      borderHex: row[6],
      textLight: row[7],
      textDark: row[8],
    });
  }

  return entries;
}

test('WCAG 2.2 relative luminance and contrast ratio calculations match reference values', () => {
  assert.equal(getRelativeLuminance('#000000'), 0);
  assert.equal(getRelativeLuminance('#FFFFFF'), 1);
  assert.equal(getContrastRatio('#FFFFFF', '#000000'), 21);

  // Alpine (#0090FF) fails with white (~3.24:1) under YIQ, but passes with slate-900 under WCAG 2.2
  const alpineFg = getAccessibleForeground('#0090FF');
  assert.equal(alpineFg, '#0F172A');
  assert.ok(
    getContrastRatio(alpineFg, '#0090FF') >= 4.5,
    `Alpine roll button contrast should be >= 4.5:1, got ${getContrastRatio(alpineFg, '#0090FF').toFixed(2)}`
  );
});

test('all 10 F1 team tokens define accessible textLight, textDark, and roll button foregrounds', () => {
  const teams = parseAvailableColors();
  assert.equal(teams.length, 10, `Expected 10 F1 teams in AVAILABLE_COLORS, found ${teams.length}`);

  for (const team of teams) {
    for (const lightSurface of LIGHT_LOG_SURFACES) {
      const ratio = getContrastRatio(team.textLight, lightSurface);
      assert.ok(
        ratio >= 4.5,
        `${team.id} textLight (${team.textLight}) on ${lightSurface} must be >= 4.5:1 (got ${ratio.toFixed(2)}:1)`
      );
    }

    for (const darkSurface of DARK_LOG_SURFACES) {
      const ratio = getContrastRatio(team.textDark, darkSurface);
      assert.ok(
        ratio >= 4.5,
        `${team.id} textDark (${team.textDark}) on ${darkSurface} must be >= 4.5:1 (got ${ratio.toFixed(2)}:1)`
      );
    }

    const rollFg = getAccessibleForeground(team.hex);
    const rollRatio = getContrastRatio(rollFg, team.hex);
    assert.ok(
      rollRatio >= 4.5,
      `${team.id} roll button foreground (${rollFg}) on ${team.hex} must be >= 4.5:1 (got ${rollRatio.toFixed(2)}:1)`
    );
  }
});

test('all semantic surface and foreground token pairs meet WCAG 2.2 AA contrast in light and dark themes', () => {
  const tokens = Object.values(SEMANTIC_COLOR_TOKENS);
  assert.ok(tokens.length > 0, 'SEMANTIC_COLOR_TOKENS should not be empty');

  for (const token of tokens) {
    assert.ok(token.light.fgClass && token.light.bgClass, `${token.id} light token must pair foreground and surface`);
    assert.ok(token.dark.fgClass && token.dark.bgClass, `${token.id} dark token must pair foreground and surface`);

    const lightRatio = getContrastRatio(token.light.fgHex, token.light.bgHex);
    assert.ok(
      lightRatio >= token.minRatio,
      `${token.id} light (${token.light.fgHex} on ${token.light.bgHex}) must be >= ${token.minRatio}:1 (got ${lightRatio.toFixed(2)}:1)`
    );

    const darkRatio = getContrastRatio(token.dark.fgHex, token.dark.bgHex);
    assert.ok(
      darkRatio >= token.minRatio,
      `${token.id} dark (${token.dark.fgHex} on ${token.dark.bgHex}) must be >= ${token.minRatio}:1 (got ${darkRatio.toFixed(2)}:1)`
    );
  }
});
