'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

test('un recurso puede cerrarse después del cierre documental de la llamada', () => {
  const console = new VirtualConsole();
  const errors = [];
  console.on('jsdomError', error => errors.push(error));
  const html = readFileSync(join(__dirname, '../prototipo/v0.14.4/index.html'), 'utf8');
  const { window } = new JSDOM(html, { url: 'http://localhost', runScripts: 'dangerously', virtualConsole: console });
  const doc = window.document;
  const get = selector => doc.querySelector(selector);
  try {
    get('[data-answer="1"]').click();
    get('#resourceButton').click();
    get('#resourceNote').value = 'Solicitud simulada.';
    get('#saveResource').click();
    get('#recordFinish').click();
    get('[data-close-record="1"]').click();
    assert.match(get('.dialog [role="status"]').textContent, /recursos por actualizar/);
    get('#closeMotive').value = 'Aviso ficticio';
    get('#closeOutcome').value = 'Comunicación realizada';
    get('#confirmIncoming').click();
    assert.match(get('#recordContent').textContent, /Recursos por actualizar \(1\)/);
    assert.match(get('#recordContent').textContent, /Llamada 1 \(cerrada\)/);
    get('[data-resource]').click();
    get('#nextResourceStatus').value = 'Cancelado';
    get('#resourceUpdateNote').value = 'Ya no se necesita el recurso.';
    get('#confirmResourceUpdate').click();
    assert.match(get('#recordContent').textContent, /Recursos por actualizar \(0\)/);
    assert.match(get('#recordContent details').textContent, /Cancelado.*Ya no se necesita el recurso/);
    assert.equal(get('[data-resource]'), null);
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
});
