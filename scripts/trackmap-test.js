import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outDir = mkdtempSync(join(tmpdir(), 'f1-trackmap-test-'));

// Compile the relevant TypeScript sources into CommonJS in a temp dir so node:test
// can import the real TrackMap, Icons, and all 24 circuit definitions directly.
execFileSync(
  process.execPath,
  [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--outDir', outDir,
    '--module', 'commonjs',
    '--moduleResolution', 'node',
    '--target', 'ES2020',
    '--jsx', 'react-jsx',
    '--esModuleInterop',
    '--skipLibCheck',
    '--resolveJsonModule',
    join(root, 'components', 'TrackMap.tsx'),
    join(root, 'components', 'Icons.tsx'),
    join(root, 'gameConfig', 'maps', 'index.ts'),
    join(root, 'gameConfig', 'constants.ts'),
  ],
  { cwd: root, stdio: 'pipe' }
);

writeFileSync(join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }));
symlinkSync(join(root, 'node_modules'), join(outDir, 'node_modules'), 'dir');
const requireFromOut = createRequire(join(outDir, 'package.json'));

const { TrackMap, classifyTrackTile, areTrackMapPropsEqual } = requireFromOut('./components/TrackMap.js');
const { F1CarIcon } = requireFromOut('./components/Icons.js');
const { MAPS } = requireFromOut('./gameConfig/maps/index.js');
const { INITIAL_PLAYER_1, INITIAL_PLAYER_2 } = requireFromOut('./gameConfig/constants.js');

test.after(() => {
  rmSync(outDir, { recursive: true, force: true });
});

function legacyClassifyTile(index, map) {
  if (index === 0) return 'start';
  if (map.pitStops.includes(index)) return 'pit';
  if (map.dangerZones.includes(index)) return 'danger';
  if (map.drsZones?.includes(index)) return 'drs';
  return 'normal';
}

test('Set-based tile classification matches legacy .includes() across all 24 maps', () => {
  const mapEntries = Object.entries(MAPS);
  assert.equal(mapEntries.length, 24, 'Expected all 24 season circuit maps');

  for (const [id, map] of mapEntries) {
    const pitStopSet = new Set(map.pitStops);
    const dangerZoneSet = new Set(map.dangerZones);
    const drsZoneSet = new Set(map.drsZones ?? []);

    for (let i = 0; i < map.totalCells; i++) {
      const expected = legacyClassifyTile(i, map);
      const actual = classifyTrackTile(i, pitStopSet, dangerZoneSet, drsZoneSet);
      assert.equal(actual, expected, `Tile mismatch on map "${id}" at cell ${i}`);
    }
  }
});

test('classifyTrackTile preserves precedence and handles optional or empty drsZones', () => {
  const overlapPit = new Set([0, 5, 10]);
  const overlapDanger = new Set([0, 5, 10, 15]);
  const overlapDrs = new Set([0, 5, 10, 15, 20]);

  assert.equal(classifyTrackTile(0, overlapPit, overlapDanger, overlapDrs), 'start');
  assert.equal(classifyTrackTile(5, overlapPit, overlapDanger, overlapDrs), 'pit');
  assert.equal(classifyTrackTile(15, overlapPit, overlapDanger, overlapDrs), 'danger');
  assert.equal(classifyTrackTile(20, overlapPit, overlapDanger, overlapDrs), 'drs');
  assert.equal(classifyTrackTile(25, overlapPit, overlapDanger, overlapDrs), 'normal');

  // Empty drsZones (simulating maps where map.drsZones is optional or empty)
  const emptyDrs = new Set(undefined ?? []);
  assert.equal(classifyTrackTile(20, new Set(), new Set(), emptyDrs), 'normal');
});

test('TrackMap and F1CarIcon are wrapped in React.memo', () => {
  const REACT_MEMO_TYPE = Symbol.for('react.memo');
  assert.equal(TrackMap.$$typeof, REACT_MEMO_TYPE, 'TrackMap should be wrapped in React.memo');
  assert.equal(TrackMap.compare, areTrackMapPropsEqual, 'TrackMap should use custom comparator');
  assert.equal(F1CarIcon.$$typeof, REACT_MEMO_TYPE, 'F1CarIcon should be wrapped in React.memo');
});

test('TrackMap comparator skips re-renders for unrelated App prop changes', () => {
  const baseProps = {
    p1: { ...INITIAL_PLAYER_1 },
    p2: { ...INITIAL_PLAYER_2 },
    winner: null,
    isDarkMode: false,
    language: 'en',
    map: MAPS.australia,
  };

  // Unrelated props changing: winner and non-rendered player fields (lastRoll, skipTurn, consecutiveSixes, isAi)
  const nextUnrelatedProps = {
    ...baseProps,
    winner: 1,
    p1: { ...baseProps.p1, lastRoll: 6, skipTurn: true, consecutiveSixes: 2 },
    p2: { ...baseProps.p2, lastRoll: 4, isAi: true },
  };

  assert.equal(areTrackMapPropsEqual(baseProps, nextUnrelatedProps), true);
});

test('TrackMap comparator triggers re-renders when map, theme, position, car colors, or ARIA metadata change', () => {
  const baseProps = {
    p1: { ...INITIAL_PLAYER_1 },
    p2: { ...INITIAL_PLAYER_2 },
    winner: null,
    isDarkMode: false,
    language: 'en',
    map: MAPS.australia,
  };

  const cases = [
    ['map change', { ...baseProps, map: MAPS.monaco }],
    ['dark mode toggle', { ...baseProps, isDarkMode: true }],
    ['language change', { ...baseProps, language: 'it' }],
    ['p1 name change', { ...baseProps, p1: { ...baseProps.p1, name: 'Renamed P1' } }],
    ['p1 position change', { ...baseProps, p1: { ...baseProps.p1, position: 5 } }],
    ['p1 laps change', { ...baseProps, p1: { ...baseProps.p1, laps: baseProps.p1.laps + 1 } }],
    ['p1 hexColor change', { ...baseProps, p1: { ...baseProps.p1, hexColor: '#00ff00' } }],
    ['p1 hexBorderColor change', { ...baseProps, p1: { ...baseProps.p1, hexBorderColor: '#009900' } }],
    ['p2 name change', { ...baseProps, p2: { ...baseProps.p2, name: 'CPU Bot' } }],
    ['p2 position change', { ...baseProps, p2: { ...baseProps.p2, position: 3 } }],
    ['p2 laps change', { ...baseProps, p2: { ...baseProps.p2, laps: baseProps.p2.laps + 1 } }],
    ['p2 hexColor change', { ...baseProps, p2: { ...baseProps.p2, hexColor: '#ff00ff' } }],
    ['p2 hexBorderColor change', { ...baseProps, p2: { ...baseProps.p2, hexBorderColor: '#990099' } }],
  ];

  for (const [label, nextProps] of cases) {
    assert.equal(
      areTrackMapPropsEqual(baseProps, nextProps),
      false,
      `Expected TrackMap to re-render on ${label}`
    );
  }
});
