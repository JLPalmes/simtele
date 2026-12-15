const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(process.argv[2] ?? 'prototipo/v0.14.5/index.html', 'utf8');
const errors = [];
function open(storageKey, data, directory={}) {
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  return new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    virtualConsole: console,
    beforeParse(window) {
      for (const [k,v] of Object.entries(directory)) window.localStorage.setItem(k,v);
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

click('#saveNow');
const legacy=state();
legacy.version='0.12.2';
window.close();
window=open('simtele-demo-v0121-state',JSON.stringify(legacy));
assert.match(get('#saveStatus').textContent,/recuperada/);
assert.match(get('#localSessions').textContent,/Práctica libre/);
assert.equal(state().active,null);
click('#localSessions');
enter('#newSessionAlias','Práctica libre');
click('#createSession');
assert.match(get('#validation').textContent,/distinto/);
enter('#newSessionAlias','Alumno B');
click('#createSession');
assert.match(get('#localSessions').textContent,/Alumno B/);
const alternate=()=>JSON.parse(window.localStorage.getItem('simtele-demo-v013-state-alumno-1'));
assert.equal(alternate().active,null);
assert.equal(alternate().sessionAlias,'Alumno B');
assert.notEqual(state().sessionAlias,'Alumno B');
click('#localSessions');
enter('#chooseSession','original');
click('#switchSession');
assert.match(get('#localSessions').textContent,/Práctica libre/);
assert.equal(state().active,null);
const persisted=Object.fromEntries(Array.from({length:window.localStorage.length},(_,i)=>{
 const k=window.localStorage.key(i);
 return [k,window.localStorage.getItem(k)];
}));
window.close();
window=open(null,null,persisted);
assert.match(get('#localSessions').textContent,/Práctica libre/);
click('#localSessions');
enter('#chooseSession','alumno-1');
click('#switchSession');
assert.equal(alternate().sessionAlias,'Alumno B');
assert.equal(alternate().reviews.length,0);
assert.deepEqual(errors,[]);
window.close();
console.log('Migración, directorio local, cambio de alumno y separación de estados verificados.');

