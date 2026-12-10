const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.9/index.html', 'utf8');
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

const key = 'simtele-demo-v09-state';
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

click('#saveNow');
const initial = state();
assert.equal(initial.people.length, 100);
assert.equal(new Set(initial.people.map(p => p.id)).size, 100);
assert.ok(initial.people.every(p => p.contacts.length && p.equipment && p.health && p.address && p.status));
click('#scenarioBank');
const cases = [...window.document.querySelectorAll('[data-scenario-id]')];
assert.equal(cases.length, 100);
assert.equal(new Set(cases.map(item => item.dataset.scenarioId)).size, 100);
assert.equal(window.document.querySelectorAll('[data-launch]').length, 74);
enter('#bankCategory', 'Agendas');
get('#bankCategory').dispatchEvent(new window.Event('change'));
assert.equal(window.document.querySelectorAll('[data-scenario-id]').length, 12);
assert.equal(window.document.querySelectorAll('[data-launch]').length, 0);
enter('#bankCategory', 'Seguridad y apoyo social');
get('#bankCategory').dispatchEvent(new window.Event('change'));
click('[data-launch="ESC-2-03"]');
enter('#alarmPerson', 'SIM-1100');
click('#confirmAlarm');
assert.equal(state().calls[1].scenarioId, 'ESC-2-03');
assert.equal(state().calls[1].priority, 'Crítica');
assert.equal(state().calls[1].person, 'SIM-1100');
assert.equal(get('[data-answer]').dataset.answer, '2');
window.close();

const old = { ...initial, version: '0.8', people: initial.people.slice(0, 4) };
old.people[0].notes = 'Nota ficticia de una sesión anterior.';
window = open('simtele-demo-v08-state', JSON.stringify(old));
assert.equal(state().people.length, 100);
assert.equal(state().people[0].notes, 'Nota ficticia de una sesión anterior.');
assert.equal(window.localStorage.getItem('simtele-demo-v08-state'), JSON.stringify(old));
assert.deepEqual(errors, []);
window.close();
console.log('Catálogo, escenarios ejecutables y ampliación de sesiones verificadas.');
