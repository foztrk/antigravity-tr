const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { applyAllPatches, buildGuardedDesktopTranslator } = require('../src/patcher');

test('IDE refreshes a stale translator even without static matches and keeps one hook', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-main-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const mainFile = path.join(dir, 'main.js');
  const original = 'import{app as a}from"electron";a.on("web-contents-created",(e,w)=>{});';
  const install = () => applyAllPatches({ ide: { mainFile } }, { rules: { main: [] } });
  const read = () => fs.readFileSync(mainFile, 'utf8');
  fs.writeFileSync(mainFile, original);
  install();
  const first = read();
  const script = buildGuardedDesktopTranslator();
  assert.ok(script && first.includes(JSON.stringify(script)));
  fs.writeFileSync(mainFile, first.replace(JSON.stringify(script), () => JSON.stringify(script + '\n// stale "text";')));
  install();
  assert.equal(read(), first);
  install();
  assert.equal(read(), first);
  assert.equal(fs.readFileSync(mainFile + '.bak', 'utf8'), original);
});
