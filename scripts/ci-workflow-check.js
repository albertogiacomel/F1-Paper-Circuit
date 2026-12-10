import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PINNED_ACTION_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_./-]+)?@[0-9a-f]{40}$/;
const PINNED_DOCKER_RE = /^docker:\/\/.+@sha256:[0-9a-f]{64}$/;
const USES_LINE_RE = /^\s*(?:-\s*)?uses:\s*(.+)$/;

export function parseUsesRef(rawValue) {
  let value = rawValue.trim();
  if ((value.startsWith("'") && value.includes("'", 1)) || (value.startsWith('"') && value.includes('"', 1))) {
    const quote = value[0];
    const endQuote = value.indexOf(quote, 1);
    value = value.slice(1, endQuote).trim();
  } else {
    value = value.replace(/\s+#.*$/, '').trim();
  }
  return value;
}

export function validateWorkflowContent(content, filename) {
  const lines = content.split(/\r?\n/);
  const checked = [];
  const errors = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*#/.test(line)) continue;
    const match = line.match(USES_LINE_RE);
    if (!match) continue;

    const ref = parseUsesRef(match[1]);
    checked.push(ref);

    if (ref.startsWith('./')) continue;
    if (ref.startsWith('docker://')) {
      if (!PINNED_DOCKER_RE.test(ref)) {
        errors.push(`${filename}:${i + 1}: docker action must be pinned to a sha256 digest (${ref})`);
      }
      continue;
    }

    if (!PINNED_ACTION_RE.test(ref)) {
      errors.push(`${filename}:${i + 1}: action must be pinned to a 40-character commit SHA (${ref})`);
    }
  }

  return { checked, errors };
}

async function main() {
  const root = resolve(import.meta.dirname, '..');
  const workflowsDir = join(root, '.github', 'workflows');
  const entries = (await readdir(workflowsDir))
    .filter((name) => /\.ya?ml$/i.test(name))
    .sort();

  assert.ok(entries.length > 0, 'Expected at least one GitHub Actions workflow file');

  let totalChecked = 0;
  const allErrors = [];

  for (const filename of entries) {
    const content = await readFile(join(workflowsDir, filename), 'utf8');
    const { checked, errors } = validateWorkflowContent(content, `.github/workflows/${filename}`);
    totalChecked += checked.length;
    allErrors.push(...errors);
  }

  assert.equal(allErrors.length, 0, `Unpinned GitHub Actions detected:\n${allErrors.join('\n')}`);
  console.log(`PASS workflows: ${entries.length} workflow file(s), ${totalChecked} action reference(s) pinned to commit SHAs`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
