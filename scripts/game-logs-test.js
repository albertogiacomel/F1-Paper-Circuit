import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

const repoRoot = resolve(import.meta.dirname, '..');
const tempDir = mkdtempSync(join(tmpdir(), 'f1-paper-circuit-logs-test-'));

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

// Compile real TypeScript modules to CommonJS in a temporary directory for Node testing
writeFileSync(join(tempDir, 'package.json'), JSON.stringify({ type: 'commonjs' }), 'utf8');
symlinkSync(join(repoRoot, 'node_modules'), join(tempDir, 'node_modules'), 'dir');

const entryFiles = [
  resolve(repoRoot, 'gamelogic/useGame.ts'),
  resolve(repoRoot, 'components/GameLogs.tsx'),
];

const program = ts.createProgram(entryFiles, {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.CommonJS,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  jsx: ts.JsxEmit.ReactJSX,
  esModuleInterop: true,
  skipLibCheck: true,
  rootDir: repoRoot,
  outDir: tempDir,
});

const emitResult = program.emit();
assert.equal(emitResult.emitSkipped, false, 'TypeScript emit should succeed');

const require = createRequire(import.meta.url);
const useGameModule = require(join(tempDir, 'gamelogic/useGame.js'));
const gameLogsModule = require(join(tempDir, 'components/GameLogs.js'));
const constantsModule = require(join(tempDir, 'gameConfig/constants.js'));
const translationsModule = require(join(tempDir, 'gameConfig/i18n/translations.js'));

const { MAX_LOGS, STORAGE_KEY, capLogs, appendLogEntry } = useGameModule;
const { GameLogs, translateLog } = gameLogsModule;
const { INITIAL_PLAYER_1, INITIAL_PLAYER_2, DEFAULT_LAPS } = constantsModule;
const { TRANSLATIONS } = translationsModule;

function makeLog(index) {
  return {
    id: `log-${index}`,
    translationKey: 'log_roll',
    args: { player: index % 2 === 1 ? 'Player 1' : 'Player 2', roll: (index % 6) + 1 },
    type: 'info',
    playerColor: index % 2 === 1 ? '#dc2626' : '#2563eb',
  };
}

test('appending 300 logs caps logs.length <= 100 and preserves f1_paper_save_v3 schema', () => {
  assert.equal(STORAGE_KEY, 'f1_paper_save_v3');
  assert.equal(MAX_LOGS, 100);

  let logs = [];
  for (let i = 1; i <= 300; i++) {
    logs = appendLogEntry(logs, makeLog(i));
  }

  assert.ok(logs.length <= 100, `Expected logs.length <= 100, got ${logs.length}`);
  assert.equal(logs.length, 100);
  assert.equal(logs[0].id, 'log-201');
  assert.equal(logs[logs.length - 1].id, 'log-300');

  const savedState = {
    gameMode: 'PVP',
    activeMapId: 'australia',
    turn: 1,
    p1: INITIAL_PLAYER_1,
    p2: INITIAL_PLAYER_2,
    winner: null,
    logs,
    totalLaps: DEFAULT_LAPS,
    manualDiceEnabled: false,
  };

  const storage = new Map();
  storage.set(STORAGE_KEY, JSON.stringify(savedState));

  const parsed = JSON.parse(storage.get(STORAGE_KEY));
  assert.deepEqual(Object.keys(parsed).sort(), [
    'activeMapId',
    'gameMode',
    'logs',
    'manualDiceEnabled',
    'p1',
    'p2',
    'totalLaps',
    'turn',
    'winner',
  ]);
  assert.ok(Array.isArray(parsed.logs));
  assert.ok(parsed.logs.length <= 100);
  assert.equal(parsed.logs[0].id, 'log-201');
  assert.equal(parsed.logs[99].id, 'log-300');
});

test('legacy saved games with more than 100 logs trim cleanly to newest 100 entries', () => {
  const legacyLogs = Array.from({ length: 300 }, (_, i) => makeLog(i + 1));
  const trimmed = capLogs(legacyLogs);

  assert.equal(trimmed.length, 100);
  assert.equal(trimmed[0].id, 'log-201');
  assert.equal(trimmed[99].id, 'log-300');
});

test('translateLog interpolates arguments cleanly and GameLogs is memoized', () => {
  const sampleLog = makeLog(4);
  assert.equal(translateLog(sampleLog, TRANSLATIONS.en), 'Player 2 rolled a 5.');
  assert.equal(translateLog(sampleLog, TRANSLATIONS.it), 'Player 2 ha tirato 5.');
  assert.equal(
    translateLog({ id: 'x', translationKey: 'missing_key', type: 'info' }, TRANSLATIONS.en),
    'missing_key'
  );
  assert.equal(GameLogs.$$typeof, Symbol.for('react.memo'), 'GameLogs should be wrapped in React.memo');
});
