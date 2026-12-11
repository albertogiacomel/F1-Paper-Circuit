import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  getRelativeLuminance,
  getContrastRatio,
  getAccessibleTextColor,
  adjustColorForContrast,
  getPillBorderColor,
  WCAG_AA_NORMAL_TEXT,
  WCAG_AA_NON_TEXT,
} from './contrast.ts';

interface ParsedTeamColor {
  id: string;
  teamName: string;
  hex: string;
}

function loadTeamColorsFromConstants(): ParsedTeamColor[] {
  const constantsPath = resolve(import.meta.dirname, '../gameConfig/constants.ts');
  const source = readFileSync(constantsPath, 'utf8');
  const matches = [...source.matchAll(/\{\s*id:\s*'([^']+)',\s*teamName:\s*'([^']+)'[^}]*hex:\s*'(#[0-9A-Fa-f]{6})'/g)];
  return matches.map((m) => ({ id: m[1], teamName: m[2], hex: m[3] }));
}

const TEAM_COLORS = loadTeamColorsFromConstants();
const LIGHT_LOG_SURFACES = ['#ffffff', '#f8fafc'];
const DARK_LOG_SURFACES = ['#0f172a', '#1e293b'];
const EDGE_CASE_COLORS = ['#FFFFFF', '#000000', '#808080', '#767676', '#777777', '#fff', '#000'];

test('loads all 10 F1 team colors from gameConfig/constants.ts', () => {
  assert.equal(TEAM_COLORS.length, 10, `Expected 10 team colors, found ${TEAM_COLORS.length}`);
});

test('getRelativeLuminance and getContrastRatio match WCAG 2.2 reference values', () => {
  assert.equal(getRelativeLuminance('#000000'), 0);
  assert.equal(getRelativeLuminance('#FFFFFF'), 1);
  assert.equal(getContrastRatio('#000000', '#FFFFFF'), 21);
  assert.equal(getContrastRatio('#FFFFFF', '#FFFFFF'), 1);
  assert.equal(getContrastRatio('#000', '#fff'), 21);
  assert.throws(() => getContrastRatio('not-a-color', '#FFFFFF'), /Invalid hex color/);
});

test('getAccessibleTextColor guarantees >= 4.5:1 contrast for all 10 F1 team colors', () => {
  for (const team of TEAM_COLORS) {
    const fg = getAccessibleTextColor(team.hex);
    const ratio = getContrastRatio(fg, team.hex);
    assert.ok(
      ratio >= WCAG_AA_NORMAL_TEXT,
      `Expected >= ${WCAG_AA_NORMAL_TEXT}:1 for ${team.id} (${team.hex}), got ${fg} (${ratio.toFixed(2)}:1)`
    );
  }
});

test('getAccessibleTextColor guarantees >= 4.5:1 contrast for extreme edge cases', () => {
  for (const hex of EDGE_CASE_COLORS) {
    const fg = getAccessibleTextColor(hex);
    const ratio = getContrastRatio(fg, hex);
    assert.ok(
      ratio >= WCAG_AA_NORMAL_TEXT,
      `Expected >= ${WCAG_AA_NORMAL_TEXT}:1 for edge color ${hex}, got ${fg} (${ratio.toFixed(2)}:1)`
    );
  }
  assert.equal(getAccessibleTextColor('#FFFFFF'), '#0f172a');
  assert.equal(getAccessibleTextColor('#000000'), '#ffffff');
  assert.equal(getAccessibleTextColor('#808080'), '#0f172a');
});

test('adjustColorForContrast enforces >= 4.5:1 on both light and dark log backgrounds for all 10 teams and edge cases', () => {
  const allColors = [...TEAM_COLORS.map((t) => t.hex), '#FFFFFF', '#000000', '#808080'];
  for (const bg of [...LIGHT_LOG_SURFACES, ...DARK_LOG_SURFACES]) {
    for (const fg of allColors) {
      const adjusted = adjustColorForContrast(fg, bg, WCAG_AA_NORMAL_TEXT);
      const ratio = getContrastRatio(adjusted, bg);
      assert.ok(
        ratio >= WCAG_AA_NORMAL_TEXT,
        `Expected adjusted ${fg} on ${bg} to reach >= 4.5:1, got ${adjusted} (${ratio.toFixed(2)}:1)`
      );
    }
  }
});

test('getPillBorderColor adds visible border for near-background fills (Haas in light mode, Red Bull in dark mode)', () => {
  const haasLightBorder = getPillBorderColor('#FFFFFF', '#f8fafc', false);
  assert.ok(haasLightBorder, 'Haas #FFFFFF should receive a contrast border on light log surface');
  assert.ok(getContrastRatio(haasLightBorder, '#f8fafc') >= WCAG_AA_NON_TEXT);

  const redBullDarkBorder = getPillBorderColor('#061D49', '#1e293b', true);
  assert.ok(redBullDarkBorder, 'Red Bull #061D49 should receive a contrast border on dark log surface');
  assert.ok(getContrastRatio(redBullDarkBorder, '#1e293b') >= WCAG_AA_NON_TEXT);

  const ferrariLightBorder = getPillBorderColor('#DC0000', '#f8fafc', false);
  assert.equal(ferrariLightBorder, undefined, 'Ferrari #DC0000 already has >= 3:1 against light surface');
});
