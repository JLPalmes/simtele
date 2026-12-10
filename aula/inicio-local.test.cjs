'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { scryptSync } = require('node:crypto');
const { openLocalData } = require('./inicio-local.cjs');

test('el primer inicio crea cuentas únicas y siguientes inicios conservan los datos', t => {
  const folder = mkdtempSync(join(tmpdir(), 'simtele-local-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const first = openLocalData(folder);
  assert.deepEqual(Object.keys(first.config), ['docente', 'alumno-a', 'alumno-b']);
  assert.equal(new Set(Object.values(first.passwords)).size, 3);
  const disk = readFileSync(first.accountsPath, 'utf8');
  for (const [alias, password] of Object.entries(first.passwords)) {
    assert.ok(!disk.includes(password));
    const account = first.config[alias];
    assert.equal(scryptSync(password, account.salt, 64).toString('hex'), account.hash);
  }
  const second = openLocalData(folder);
  assert.equal(second.passwords, undefined);
  assert.deepEqual(second.config, first.config);
  assert.equal(second.statePath, first.statePath);
});
