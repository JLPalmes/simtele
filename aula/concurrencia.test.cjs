'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, scryptSync } = require('node:crypto');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { once } = require('node:events');
const { runInNewContext } = require('node:vm');
const { networkInterfaces, tmpdir } = require('node:os');
const { join } = require('node:path');
const { start } = require('./server.cjs');

test('conserva los borradores cuando guardan 40 alumnos a la vez', async t => {
  let interfaces;
  try {
    interfaces = Object.values(networkInterfaces()).flat();
  } catch (error) {
    if (error.code !== 'ERR_SYSTEM_ERROR') throw error;
    interfaces = [];
  }
  if (!interfaces.some(({ address, family, internal }) =>
    family === 'IPv4' && !internal && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(address))) {
    if (process.env.GITHUB_ACTIONS === 'true') assert.fail('El agente de CI necesita una interfaz de red privada.');
    t.skip('Este entorno no tiene una interfaz de red privada para abrir el aula.');
    return;
  }
  const folder = mkdtempSync(join(tmpdir(), 'simtele-concurrencia-'));
  const statePath = join(folder, 'entregas.json');
  const pupils = Array.from({ length: 40 }, (_, index) => {
    const id = (index + 1).toString(16).padStart(32, '0');
    const code = id.slice(-20).toUpperCase();
    return { id, code, label: 'Alumno ' + index };
  });
  const fixtures = pupils.map(({ id, code, label }) => ({
    id, student: 'aula-' + id, studentLabel: label, scenario: 'ESC-8-03',
    console: true, teacher: 'docente', assignedAt: '2026-01-01T10:00:00.000Z',
    codeHash: createHash('sha256').update(code).digest('hex')
  }));
  writeFileSync(statePath, JSON.stringify(fixtures));
  const salt = '0123456789abcdef0123456789abcdef';
  const config = { docente: { role: 'docente', salt, hash: scryptSync('prueba', salt, 64).toString('hex') } };
  const server = start({ config, statePath, desktop: true });
  server.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(folder, { recursive: true, force: true });
  });
  await once(server, 'listening');
  const local = 'http://127.0.0.1:' + server.address().port;
  const get = async (url, cookie) => (await fetch(url, { headers: { Cookie: cookie } })).text();
  const post = (url, data, cookie) => fetch(url, {
    method: 'POST', redirect: 'manual', body: new URLSearchParams(data),
    headers: cookie ? { Cookie: cookie } : {}
  });
  const cookie = response => response.headers.get('set-cookie').split(';')[0];
  const teacher = cookie(await post(local + '/login', { alias: 'docente', password: 'prueba' }));
  const teacherPage = await get(local, teacher);
  const csrf = teacherPage.match(/name="csrf" value="([^"]+)"/)[1];
  assert.equal((await post(local + '/open-classroom', { csrf }, teacher)).status, 303);
  const address = (await get(local, teacher)).match(/http:\/\/\d+\.\d+\.\d+\.\d+:\d+/)[0];
  await Promise.all(pupils.map(async pupil => {
    const access = await post(address + '/entrar-aula', { code: pupil.code });
    assert.equal(access.headers.get('location'), '/console?id=' + pupil.id);
    pupil.cookie = cookie(access);
    const html = await get(address + access.headers.get('location'), pupil.cookie);
    pupil.csrf = JSON.parse(html.match(/id="aulaExercise">([^<]+)<\/script>/)[1]).csrf;
  }));

  for (const count of [2, 10, 40]) {
    const started = performance.now();
    const statuses = await Promise.all(pupils.slice(0, count).map(async pupil => {
      const draft = { format: 'simtele-prototipo', revision: count,
        state: { calls: [], incomingAudit: [], notes: pupil.label + ' ' + 'x'.repeat(100000) } };
      return (await post(address + '/save-draft', {
        id: pupil.id, csrf: pupil.csrf, draft: JSON.stringify(draft)
      }, pupil.cookie)).status;
    }));
    assert.deepEqual(statuses, Array(count).fill(204));
    const saved = JSON.parse(readFileSync(statePath, 'utf8'));
    for (let index = 0; index < count; index++) {
      assert.equal(saved[index].draft.revision, count);
      assert.ok(saved[index].draft.state.notes.startsWith(pupils[index].label + ' '));
    }
    t.diagnostic(count + ' guardados de 100 kB: ' + Math.round(performance.now() - started) + ' ms en total');
  }

  const personal = await fetch(address + '/acceso');
  assert.match(personal.headers.get('content-security-policy'), /script-src 'self'/);
  assert.match(await personal.text(), /data-personal-access/);
  const status = await (await fetch(local + '/classroom-status', {headers:{Cookie:teacher}})).json();
  assert.equal(status.entries.filter(item=>item.state==='Ha entrado').length,40);
  assert.equal((await fetch(address + '/classroom-status', {headers:{Cookie:pupils[0].cookie}})).status,404);

  await post(local + '/close-classroom', {csrf}, teacher);
  assert.equal((await post(local + '/open-classroom', {csrf}, teacher)).status,303);
  const reopened = (await get(local, teacher)).match(/http:\/\/\d+\.\d+\.\d+\.\d+:\d+/)[0];
  assert.equal(reopened,address);
  for (const [index,pupil] of pupils.slice(0,2).entries()) {
    let access;
    if(index===0){
      const field={value:''};
      const login={
        elements:{namedItem:()=>field},
        requestSubmit:()=>{access=post(reopened+'/entrar-aula',{code:field.value});}
      };
      let cleared;
      runInNewContext(readFileSync(join(__dirname,'aula-client.js'),'utf8'),{
        document:{querySelector:()=>login,getElementById:()=>null,querySelectorAll:()=>[]},
        location:{hash:'#codigo='+pupil.code,pathname:'/acceso'},
        history:{replaceState:(_state,_title,path)=>{cleared=path;}},
        URLSearchParams
      });
      assert.equal(cleared,'/acceso');
    }else{
      access=post(reopened+'/entrar-aula',{code:pupil.code.toLowerCase()});
    }
    access=await access;
    const direct = access.headers.get('location');
    assert.equal(direct,'/console?id='+pupil.id);
    const session = cookie(access);
    const html = await get(reopened+direct,session);
    const exercise = JSON.parse(html.match(/id="aulaExercise">([^<]+)<\/script>/)[1]);
    assert.equal(exercise.draft.revision,40);
    assert.ok(exercise.draft.state.notes.startsWith(pupil.label+' '));
    const other=pupils[1-index];
    assert.equal((await fetch(reopened+'/console?id='+other.id,{headers:{Cookie:session}})).status,404);
  }
});
