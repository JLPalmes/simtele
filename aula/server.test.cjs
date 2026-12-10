'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scryptSync } = require('node:crypto');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { start } = require('./server.cjs');

test('puestos separados, permisos, entrega única y persistencia', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'simtele-aula-'));
  const statePath = join(temp, 'entregas.json');
  const salt = '0123456789abcdef0123456789abcdef';
  const config = Object.fromEntries([['docente','docente'],['alumno-a','alumno'],['alumno-b','alumno']].map(([alias,role])=>{
    return [alias,{role,salt,hash:scryptSync('prueba-'+alias,salt,64).toString('hex')}];
  }));
  const server = start({config,statePath});
  t.after(() => {
    server.close();
    rmSync(temp,{recursive:true,force:true});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url = 'http://127.0.0.1:'+server.address().port;
  const get = cookie => fetch(url,{headers:cookie?{Cookie:cookie}:{}});
  const post = (path, body, cookie) => fetch(url+path,{
    method:'POST',redirect:'manual',body:new URLSearchParams(body),headers:cookie?{Cookie:cookie}:{}
  });
  async function login(alias){
    const response=await post('/login',{alias,password:'prueba-'+alias});
    assert.equal(response.status,303);
    const cookie=response.headers.get('set-cookie').split(';')[0];
    const html=await (await get(cookie)).text();
    return {cookie,csrf:html.match(/name="csrf" value="([^"]+)"/)[1]};
  }
  const teacher=await login('docente');
  const student=await login('alumno-a');
  const other=await login('alumno-b');
  assert.match(await (await get()).text(),/Acceso a SIMTELE Aula/);
  const proposed={student:'alumno-a',scenario:'ESC-6-01'};
  assert.equal((await post('/assign',{csrf:student.csrf,...proposed},student.cookie)).status,403);
  assert.equal((await post('/assign',proposed,teacher.cookie)).status,403);
  assert.equal((await post('/assign',{csrf:teacher.csrf,...proposed},teacher.cookie)).status,303);
  const exercise=await (await get(student.cookie)).text();
  assert.match(exercise,/Iniciar llamada simulada/);
  assert.doesNotMatch(exercise,/nadie contesta|Sigo con molestias/);
  assert.doesNotMatch(exercise,/Resultado del guion/);
  const id=exercise.match(/name="id" value="([^"]+)"/)[1];
  assert.match(await (await get(other.cookie)).text(),/No tienes ejercicios asignados/);
  const answer={id,attemptCount:'2',result:'Comunicación realizada',note:'Seguimiento registrado. <texto>'};
  assert.equal((await post('/submit',{...answer,attemptCount:'0',csrf:student.csrf},student.cookie)).status,400);
  assert.equal((await post('/attempt',{id,attemptCount:'0',csrf:student.csrf},student.cookie)).status,303);
  assert.equal((await post('/attempt',{id,attemptCount:'0',csrf:student.csrf},student.cookie)).status,409);
  const first=await (await get(student.cookie)).text();
  assert.match(first,/nadie contesta/);
  assert.doesNotMatch(first,/Sigo con molestias/);
  assert.equal((await post('/attempt',{id,attemptCount:'1',csrf:student.csrf},student.cookie)).status,303);
  assert.match(await (await get(student.cookie)).text(),/Sigo con molestias/);
  assert.equal((await post('/attempt',{id,attemptCount:'2',csrf:student.csrf},student.cookie)).status,409);
  assert.equal((await post('/submit',{csrf:other.csrf,...answer},other.cookie)).status,404);
  assert.equal((await post('/submit',{csrf:student.csrf,...answer},student.cookie)).status,303);
  assert.equal((await post('/submit',{csrf:student.csrf,...answer},student.cookie)).status,409);
  const report=await (await get(teacher.cookie)).text();
  assert.match(report,/Entregado/);
  assert.match(report,/Resultado del guion: Comunicación realizada/);
  assert.match(report,/Seguimiento registrado\. &lt;texto&gt;/);
  const saved=JSON.parse(readFileSync(statePath,'utf8'))[0];
  assert.equal(saved.submission.note,answer.note);
  assert.deepEqual(saved.attempts.map(item=>item.outcome),['Sin respuesta','Comunicación realizada']);
  assert.match(report,/Intentos de llamada/);
  assert.equal(Object.keys(require('./cases.json')).length,20);
  assert.equal((await post('/logout',{csrf:student.csrf},student.cookie)).status,303);
  assert.match(await (await get(student.cookie)).text(),/Acceso a SIMTELE Aula/);
});
