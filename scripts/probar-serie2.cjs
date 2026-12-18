'use strict';
const {chromium}=require('playwright');
const {start}=require('../aula/server.cjs');
const assert=require('node:assert/strict');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {once}=require('node:events');
const {scryptSync}=require('node:crypto');
async function run(){
 const folder=mkdtempSync(join(tmpdir(),'simtele2-'));
 const salt='0123456789abcdef0123456789abcdef';
 const statePath=join(folder,'aula.json');
 const config={docente:{role:'docente',salt,hash:scryptSync('prueba',salt,64).toString('hex')}};
 const server=start({config,statePath,desktop:true});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 let browser;
 try{
 browser=await chromium.launch({channel:'chrome'});
 const teacher=await browser.newPage();
 teacher.setDefaultTimeout(6000);
 const base='http://127.0.0.1:'+server.address().port;
 await teacher.request.post(base+'/login',{form:{alias:'docente',password:'prueba'}});
 await teacher.goto(base);
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click();
 await click(teacher,'Abrir aula en la red local');
 const address=await teacher.locator('#classroom-address').inputValue();
 const errors=[];
 const groups=[['P2-0',['AA','BB','CC']],['P2-ESC-6-03',['DD']],['P2-ESC-1-01',['EE']]];
 for(const [scenario,students] of groups){
  await teacher.selectOption('[name=scenario]',scenario);
  await teacher.fill('[name=students]',students.join('\n'));
  if(scenario!=='P2-0')await teacher.check('[name=guided]');
  await click(teacher,'Generar códigos');
  await teacher.getByRole('row').filter({hasText:students[0]}).locator('code').waitFor();
 }
 const records=()=>JSON.parse(readFileSync(statePath,'utf8'));
 const pages=await Promise.all(groups.flatMap(([scenario,students])=>students.map(async alias=>{
  const code=await teacher.getByRole('row').filter({hasText:alias}).locator('code').textContent();
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.setDefaultTimeout(6500);
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  const url=address+'/acceso?codigo='+code;
  await p.goto(url);
  const agenda=scenario==='P2-ESC-6-03';
  await click(p,agenda?'Realizar llamada':'Atender');
  const msg='Buenos días, soy '+alias+' de teleasistencia. '+(agenda?'Felicidades por su aniversario. ¿Tiene planes?':'¿Qué ha pasado?');
  await p.fill('#speech',msg);await click(p,'Enviar');
  await p.waitForFunction(()=>!writing&&live().chat.length>=3);
  assert.match(await p.innerText('#chat'),agenda?/familiares/:/suelo|caído/);
  assert.equal(await p.evaluate(()=>s.mode),scenario==='P2-0'?'Autónoma':'Guiada');
  return {p,url,msg,alias};
 })));
 await Promise.all(pages.map(async({p,msg,alias})=>{
  await p.waitForFunction(text=>!saving&&revision>0&&live().chat.some(pair=>pair[1]===text),msg);
  const entry=records().find(x=>x.studentLabel===alias);
  assert.ok(entry.draft.state.calls[0].chat.some(pair=>pair[1]===msg));
  const other=records().find(x=>x.studentLabel!==alias);
  assert.equal((await p.request.get(address+'/console?id='+other.id)).status(),404);
  await p.reload();
  await p.waitForFunction(text=>live()?.chat.some(x=>x[1]===text),msg);
  await click(p,'Sesión');await click(p,'Finalizar y revisar');await click(p,'Terminar y evaluar');
  await click(p,'Entregar al docente');await p.getByText('Entregado',{exact:true}).waitFor();
  console.log(alias,'acceso, aislamiento, recuperación y entrega OK');
 }));
 for(const a of records()){
  assert.ok(!a.draft&&a.submission.puesto.assessment.skills.length);
  await teacher.goto(base+'/review?id='+a.id);
  assert.ok((await teacher.textContent('body')).includes('soy '+a.studentLabel+' de teleasistencia'));
  const criteria=teacher.locator('select[name^=rubric-]');
  assert.equal(await criteria.count(),5);
  for(const field of await criteria.all())await field.selectOption('en-proceso');
  const comment='Revisar el registro de '+a.studentLabel;
  await teacher.fill('[name=feedback]',comment);
  await click(teacher,'Finalizar revisión');
  const {p}=pages.find(entry=>entry.alias===a.studentLabel);
  await p.reload();
  await p.getByText(comment,{exact:true}).waitFor();
 }
 assert.deepEqual(errors,[]);
 console.log('5 entregas revisadas');
 }finally{
 await browser?.close();server.closeAllConnections();server.close();rmSync(folder,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
