'use strict';

// Ejecutar con node scripts/probar-enlace-personal.cjs (requiere Chrome).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { scryptSync } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { once } = require('node:events');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { start } = require('../aula/server.cjs');

async function main() {
  const directory = mkdtempSync(join(tmpdir(), 'simtele-browser-'));
  const salt = '0123456789abcdef0123456789abcdef';
  const server = start({
    desktop: true,
    statePath: directory + '/data.json',
    config: { docente: { role: 'docente', salt, hash: scryptSync('prueba', salt, 64).toString('hex') } }
  });
  let browser;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    browser = await chromium.launch({
      ...(process.env.SIMTELE_BROWSER_PATH ? { executablePath: process.env.SIMTELE_BROWSER_PATH } : { channel: 'chrome' }),
      headless: true
    });
    const teacher = await browser.newPage();
    await teacher.goto('http://127.0.0.1:' + server.address().port);
    await teacher.getByLabel('Alias', { exact: true }).fill('docente');
    await teacher.getByLabel('Clave', { exact: true }).fill('prueba');
    await teacher.getByRole('button', { name: 'Entrar', exact: true }).click();
    await teacher.getByRole('button', { name: 'Abrir aula en la red local' }).click();
    const address = await teacher.getByLabel('Dirección del aula').inputValue();
    await teacher.getByLabel('Caso para el aula').selectOption('ESC-8-03');
    await teacher.getByLabel('Alumnos (un alias por línea)').fill('Alumno prueba');
    await teacher.getByRole('button', { name: 'Generar códigos' }).click();
    const code = await teacher.locator('code').first().textContent();
    await teacher.evaluate(() => {
      document.execCommand = () => {
        window.copiedLink = document.getElementById('classroom-link').value;
        return true;
      };
    });
    await teacher.getByRole('button', { name: 'Copiar enlace personal', exact: true }).click();
    const personalLink = await teacher.evaluate(() => window.copiedLink);
    assert.equal(personalLink, address + '/acceso?codigo=' + code);
    for (const [javaScriptEnabled, separator] of [[true, '?'], [false, '?'], [true, '#']]) {
      const context = await browser.newContext({ javaScriptEnabled });
      try {
        const student = await context.newPage();
        await student.goto(address + '/acceso' + separator + 'codigo=' + code);
        await student.waitForURL(/\/console\?id=/);
        assert.equal(await student.getByLabel('Código individual').count(), 0);
        assert.ok(!student.url().includes(code));
        const invalid = await student.request.get(address + '/acceso?codigo=XXXXXXXX');
        assert.equal(invalid.status(), 401);
        console.log('OK: acceso ' + separator + ' con JavaScript ' + javaScriptEnabled + ' y rechazo de código inválido');
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser?.close();
    server.close();
    rmSync(directory, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
