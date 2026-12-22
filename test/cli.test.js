import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/huekit.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });

test('formats', () => {
  assert.match(run('#e4572e').stdout, /500 +#e4572e +#\w{6} +<- your colour/);
  assert.match(run('rgb(228 87 46)', '--format', 'css').stdout, /--color-brand-500: #e4572e;/);
  assert.match(run('teal', '--format', 'html').stdout, /^<!DOCTYPE html>[^]*<\/html>\n$/);
  assert.equal(JSON.parse(run('#e4572e', '--json').stdout).brand.$type, 'color');
});

test('--out never overwrites without --force', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'huekit-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const out = join(dir, 'палитра.css');
  assert.equal(run('teal', '--format', 'css', '--out', out).status, 0);
  const before = readFileSync(out, 'utf8');
  const refused = run('red', '--format', 'css', '--out', out);
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /--force/);
  assert.equal(readFileSync(out, 'utf8'), before);
  assert.equal(run('red', '--format', 'css', '--out', out, '--force').status, 0);
  assert.match(readFileSync(out, 'utf8'), /#ff0000/);
  const missing = run('red', '--out', join(dir, 'no', 'x.css'));
  assert.equal(missing.status, 2);
  assert.doesNotMatch(missing.stderr, /\n\s+at /);
});

test('bad usage', () => {
  for (const args of [[], ['nope'], ['red', 'blue'], ['red', '--format', 'xml'], ['red', '--format', 'constructor'], ['red', '--nope'], ['#ff000080']]) {
    const { status, stderr } = run(...args);
    assert.equal(status, 2, args.join(' '));
    assert.match(stderr, /Usage:/);
  }
  assert.equal(run('--help').status, 0);
  assert.match(run('--version').stdout, /^\d+\.\d+\.\d+\n$/);
});
