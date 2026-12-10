const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.14/index.html', 'utf8');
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

const key = 'simtele-demo-v013-state-original';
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

click('[data-answer="1"]');
click('#finishCall');
click('[data-close-record="1"]');
enter('#closeMotive','Alarma personal');
enter('#closeOutcome','Comunicación realizada');
click('#confirmIncoming');
click('#assessmentPanel');
assert.match(get('#assessmentProgress').textContent,/0 de 1.*0 por completar.*1 sin revisar/);
click('#nextAssessment');
enter('#assessmentFeedback','Revisar la valoración.');
click('#saveAssessmentReview');
assert.match(get('#assessmentProgress').textContent,/0 de 1.*1 por completar.*0 sin revisar/);
click('#editRubric');
enter('[data-weight="valuation"]','0');
click('#saveRubric');
assert.equal(state().rubric.version,2);
click('#nextAssessment');
assert.equal(get('#assessmentFeedback').value,'Revisar la valoración.');
assert.match(get('.dialog').textContent,/Rúbrica v1 · Revisión en curso/);
enter('#assessmentManual','yes');
click('#saveAssessmentReview');
assert.match(get('#assessmentProgress').textContent,/1 de 1.*0 por completar.*0 sin revisar/);
assert.equal(window.document.querySelectorAll('[data-review]').length,1);
click('[data-review="2"]');
assert.match(get('.dialog').textContent,/2 \/ 3 puntos/);
click('[data-past-review="1"]');
assert.match(get('.dialog').textContent,/1 \/ 2 puntos/);
let printed=0;
window.print=()=>{
  const report=get('#reviewPrintout');
  assert.match(report.textContent,/Alumno 07/);
  assert.match(report.textContent,/RúbricaVersión 1/);
  assert.match(report.textContent,/1 \/ 2 puntos de evidencia/);
  assert.match(report.textContent,/Valoración docente pendiente/);
  assert.match(report.textContent,/Revisar la valoración\./);
  assert.ok(window.document.body.classList.contains('review-printing'));
  assert.ok(report.querySelector('thead'));
  assert.ok(!report.querySelector('button'));
  printed++;
};
click('#printReview');
assert.equal(printed,1);
assert.equal(window.document.querySelector('#reviewPrintout'),null);
assert.ok(!window.document.body.classList.contains('review-printing'));
assert.equal(state().reviews.length,2);
assert.deepEqual(errors,[]);
window.close();
console.log('Impresión de revisión histórica y restauración del panel verificadas.');
