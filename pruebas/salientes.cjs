const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.10/index.html', 'utf8');
const errors = [];
function open(storageKey, data) {
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  return new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    virtualConsole: console,
    beforeParse(window) {
      if (storageKey) window.localStorage.setItem(storageKey, data);
    }
  }).window;
}

const key = 'simtele-demo-v010-state';
let window = open();
const get = selector => {
  const element = window.document.querySelector(selector);
  assert.ok(element, selector);
  return element;
};
const click = selector => {
  const element = get(selector);
  assert.equal(element.disabled, false, selector);
  element.click();
};
const enter = (selector, value) => { get(selector).value = value; };
const state = () => JSON.parse(window.localStorage.getItem(key));

function prepare(id) {
  click('#scenarioBank');
  click('[data-launch="'+id+'"]');
  enter('#scenarioPerson', 'SIM-1007');
  click('#prepareScenario');
}
function finish(result) {
  click('#finishCall');
  enter('#motive', 'Seguimiento programado');
  enter('#result', result);
  click('#saveClose');
}
prepare('ESC-6-01');
const agendaId = state().agendas.at(-1).id;
const agenda = () => state().agendas.find(a => a.id === agendaId);
assert.equal(agenda().scenarioId, 'ESC-6-01');
assert.equal(agenda().state, 'Pendiente');
click('#makeCall');
click('#dialNow');
assert.match(get('.call-response').textContent, /nadie contesta/);
assert.equal(state().active.recipient, 'Persona usuaria');
finish('Comunicación realizada');
assert.equal(agenda().state, 'Pendiente');
assert.equal(state().agendaAttempts.at(-1).simulatedOutcome, 'Sin respuesta');
assert.equal(state().agendaAttempts.at(-1).outcome, 'Comunicación realizada');

const saved = state();
window.close();
window = open(key, JSON.stringify(saved));
click('#makeCall');
click('#dialNow');
assert.match(get('.call-response').textContent, /sigo con molestias/i);
finish('Comunicación realizada');
assert.equal(agenda().state, 'Realizada');
assert.equal(agenda().attempts, 2);

prepare('ESC-7-05');
click('#dialNow');
assert.match(get('.call-response').textContent, /contacto habitual no está/);
assert.equal(state().active.recipient, 'Contacto familiar autorizado');
assert.equal(state().active.agenda, undefined);
finish('Atiende un tercero');
assert.equal(state().calls.at(-1).closing.result, 'Atiende un tercero');
assert.equal(state().calls.at(-1).simulation.outcome, 'Atiende un tercero');
assert.equal(state().agendas.length, saved.agendas.length);
assert.deepEqual(errors, []);
window.close();
console.log('Guiones, reintentos, registro de resultados y salientes verificadas.');
