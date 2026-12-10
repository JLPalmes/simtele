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
  assert.equal(Object.keys(require('./cases.json')).length,32);
  for(const scenario of ['ESC-9-06','ESC-8-03']){
    assert.equal((await post('/assign',{csrf:teacher.csrf,student:'alumno-b',scenario},teacher.cookie)).status,303);
  }
  const assigned=await (await get(other.cookie)).text();
  const ids=[...new Set([...assigned.matchAll(/name="id" value="([^"]+)"/g)].map(match=>match[1]))];
  const [fileId,alarmId]=ids;
  const file={id:fileId,attemptCount:'0',csrf:other.csrf,note:'Solicito la validación correspondiente.'};
  assert.equal((await post('/submit',{...file,result:'Aplicar cambio',source:'Tercero ficticio'},other.cookie)).status,400);
  assert.equal((await post('/submit',{...file,result:'Elevar a supervisión'},other.cookie)).status,400);
  assert.equal((await post('/submit',{...file,result:'Elevar a supervisión',source:'Tercero ficticio'},other.cookie)).status,303);
  assert.equal((await post('/attempt',{id:alarmId,attemptCount:'0',csrf:other.csrf},other.cookie)).status,303);
  const alarm={id:alarmId,attemptCount:'1',csrf:other.csrf,result:'Sin respuesta',note:'Verifico avisos del terminal y registro el seguimiento.'};
  assert.equal((await post('/submit',alarm,other.cookie)).status,400);
  assert.equal((await post('/submit',{...alarm,priority:'Alta'},other.cookie)).status,303);
  const review=await (await get(teacher.cookie)).text();
  assert.match(review,/Procedencia: Tercero ficticio/);
  assert.match(review,/Prioridad registrada: Alta · Prioridad del guion: Alta/);
  const feedback='Justifica cuándo corresponde reintentar.';
  assert.equal((await post('/review',{id,feedback,csrf:student.csrf},student.cookie)).status,403);
  assert.equal((await post('/review',{id,feedback,csrf:teacher.csrf},teacher.cookie)).status,303);
  assert.equal((await post('/review',{id,feedback,csrf:teacher.csrf},teacher.cookie)).status,409);
  assert.match(await (await get(teacher.cookie)).text(),/2 por revisar.*1 revisadas/);
  assert.match(await (await get(student.cookie)).text(),/Justifica cuándo corresponde reintentar/);
  assert.doesNotMatch(await (await get(other.cookie)).text(),/Justifica cuándo corresponde reintentar/);
  assert.equal(JSON.parse(readFileSync(statePath,'utf8'))[0].review.feedback,feedback);
  assert.equal((await post('/logout',{csrf:student.csrf},student.cookie)).status,303);
  assert.match(await (await get(student.cookie)).text(),/Acceso a SIMTELE Aula/);
});
