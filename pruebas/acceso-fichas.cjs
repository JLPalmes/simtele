const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.12.2/index.html', 'utf8');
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

const key = 'simtele-demo-v0121-state';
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

function openPractice(index, decision) {
  click('#filePracticeBank');
  assert.equal(get('#bankCategory').value,'Administración');
  assert.equal(window.document.querySelectorAll('[data-launch]').length,6);
  click('[data-launch="ESC-9-0'+index+'"]');
  click('#openFilePractice');
  enter('#practiceDecision', decision);
  get('#practiceDecision').dispatchEvent(new window.Event('change'));
  enter('#practiceSource', 'Fuente ficticia');
  enter('#practiceReason', 'Justificación del ejercicio.');
}
const submit = () => { click('#saveFilePractice'); click('#dialogCancel'); };
click('#saveNow');
const initial = state();
openPractice(1,'Aplicar cambio');
click('#saveFilePractice');
assert.match(get('#validation').textContent, /Introduzca/);
enter('#practiceValue','Sector ficticio 12, unidad 4');
submit();
openPractice(2,'Aplicar cambio');
enter('#practiceRole','Sobrina');
enter('#practiceName','Contacto de práctica A');
enter('#practiceExtension','600000000');
click('#saveFilePractice');
assert.match(get('#validation').textContent,/EXT-/);
enter('#practiceExtension','EXT-PR-A');
submit();
openPractice(3,'Aplicar cambio');
enter('#practiceContact','0');
submit();
openPractice(4,'Aplicar cambio');
enter('#practiceValue','Movilidad reducida y uso de andador');
submit();
openPractice(5,'Aplicar cambio');
enter('#practiceValue','16:00 a 18:00');
submit();
openPractice(6,'Elevar a supervisión');
assert.ok(![...get('#practiceDecision').options].some(o=>o.value==='Aplicar cambio'));
submit();
const saved = state();
assert.equal(saved.filePractices.length,6);
assert.equal(saved.filePractices[0].change.before,initial.people[0].address);
assert.equal(saved.filePractices[2].change.after,null);
assert.equal(saved.filePractices[5].change,null);
assert.deepEqual(saved.people,initial.people);
window.close();

window=open(key,JSON.stringify(saved));
click('#reviewFilePractices');
assert.equal(window.document.querySelectorAll('[data-file-practice]').length,6);
assert.deepEqual(errors,[]);
window.close();
console.log('Seis prácticas de expediente, límites de edición e historial verificados.');
