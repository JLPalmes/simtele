'use strict';
const {chromium,_electron}=require('playwright');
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
 const executablePath=process.env.SIMTELE_TEST_EXE;
 const statePath=join(folder,executablePath?'entregas.json':'aula.json');
 const config={docente:{role:'docente',salt,hash:scryptSync('prueba',salt,64).toString('hex')}};
 let browser,app,server,teacher,base;
 try{
 browser=await chromium.launch({channel:'chrome'});
 if(executablePath){
  app=await _electron.launch({executablePath,args:['--user-data-dir='+folder]});
  teacher=await app.firstWindow();
  await teacher.getByRole('heading',{name:'SIMTELE Docente',exact:true}).waitFor();
  base=new URL(teacher.url()).origin;
 }else{
  server=start({config,statePath,desktop:true});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  teacher=await browser.newPage();
  base='http://127.0.0.1:'+server.address().port;
  await teacher.request.post(base+'/login',{form:{alias:'docente',password:'prueba'}});
  await teacher.goto(base);
 }
 teacher.setDefaultTimeout(10000);
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click();
 await click(teacher,'Abrir aula en la red local');
 const address=await teacher.locator('#classroom-address').inputValue();
 const roster='AA\nBB\nCC';
 await teacher.fill('[name=students]',roster);
 await click(teacher,'Guardar lista');
 await teacher.getByText(/Lista guardada en este equipo/).waitFor();
 await teacher.fill('[name=students]','AA\naa');
 await click(teacher,'Guardar lista');
 await teacher.getByText(/40 alias distintos/).waitFor();
 await click(teacher,'Recuperar lista');
 assert.equal(await teacher.inputValue('[name=students]'),roster);
 await teacher.reload();
 assert.equal(await teacher.inputValue('[name=students]'),roster);
 await teacher.waitForFunction(()=>document.querySelector('#model-status').textContent&&!document.querySelector('#refresh-models').disabled);
 const ids=await teacher.locator('[name=aiModel] option').evaluateAll(options=>options.map(x=>x.value));
 const local=await require('../aula/ia.cjs').availableModels().catch(()=>[]);
 assert.deepEqual(ids,['',...local.map(([id])=>id)]);
 console.log('Lista recuperada y modelos disponibles',ids);
 const errors=[];
 const groups=[['P2-0',['AA','BB','CC']],['P2-ESC-6-03',['DD']],['P2-ESC-1-01',['EE']]];
 for(const [scenario,students] of groups){
  await teacher.selectOption('[name=scenario]',scenario);
  await teacher.fill('[name=students]',students.join('\n'));
  if(scenario!=='P2-0')await teacher.check('[name=guided]');
  await click(teacher,'Generar códigos');
  await teacher.getByRole('row').filter({has:teacher.getByRole('cell',{name:students[0],exact:true})}).locator('code').waitFor();
 }
 const records=()=>JSON.parse(readFileSync(statePath,'utf8'));
 const pages=await Promise.all(groups.flatMap(([scenario,students])=>students.map(async alias=>{
  const code=await teacher.getByRole('row').filter({has:teacher.getByRole('cell',{name:alias,exact:true})}).locator('code').textContent();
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
  if(alias==='AA'){
    await click(p.locator('#file'),'Vivienda');
    await click(p.locator('#file'),'Contactos');
    await click(p.locator('#file'),'Vivienda');
    assert.deepEqual(await p.evaluate(()=>live().consultas.map(x=>x.apartado)),['Vivienda','Contactos']);
  }
  return {p,url,msg,alias};
 })));
 await require('./probar-supervision.cjs')({teacher,base,pages,click,address});
 await Promise.all(pages.map(async({p,msg,alias})=>{
  await p.waitForFunction(text=>!saving&&revision>0&&live().chat.some(pair=>pair[1]===text),msg);
  const entry=records().find(x=>x.studentLabel===alias);
  assert.ok(entry.draft.state.calls[0].chat.some(pair=>pair[1]===msg));
  const other=records().find(x=>x.studentLabel!==alias);
  assert.equal((await p.request.get(address+'/console?id='+other.id)).status(),404);
  await p.reload();
  await p.waitForFunction(text=>live()?.chat.some(x=>x[1]===text),msg);
  if(alias==='DD'){
   await p.fill('#speech','Gracias por contarme sus planes. Que disfrute con su familia, hasta luego.');
   await click(p,'Enviar');
   await p.waitForFunction(()=>!writing&&live().chat.length>=5);
   await click(p,'Preparar cierre');
   await click(p,'Finalizar comunicación');
   await p.selectOption('dialog [name=resultado]','Comunicación realizada');
   await p.fill('dialog [name=summary]','Se felicita al titular. Espera la visita de su familia por la tarde.');
   await p.selectOption('dialog [name=state]','Realizada');
   await click(p,'Guardar informe');
   await p.waitForFunction(()=>!dlg.open&&s.calls[0].report);
   assert.equal(await p.evaluate(()=>s.tasks[0].state),'Realizada');
   assert.equal(await p.evaluate(()=>s.calls[0].semantic.estado),'Cumplido');
  }
  if(alias==='CC'){
   await click(p,'Valorar y clasificar');
   await p.selectOption('dialog [name=priority]','Alta');
   await p.selectOption('dialog [name=category]','Sanitaria');
   await p.fill('dialog [name=reason]','Caída con dolor en la cadera');
   await p.fill('dialog [name=notes]','Refiere que sigue en el suelo.');
   await click(p,'Registrar valoración');
   await p.waitForFunction(()=>!dlg.open&&live().eval);
   const ask=async(kind,text)=>{
    await click(p,'Contactos y recursos');
    await click(p.locator('dialog tr').filter({hasText:kind}),'Solicitar');
    await p.fill('dialog [name=msg]',text);
    await click(p,'Transmitir');
    await p.waitForFunction(()=>!dlg.open);
   };
   await ask('UM-02','Comprobar el estado de Carmen en el domicilio.');
   await p.evaluate(()=>{tick(550);draw()});
   assert.equal(await p.evaluate(()=>s.jobs[0].state),'En portal');
   const banner=p.locator('#requests button');
   assert.match(await banner.innerText(),/UM-02.*VN-041.*Acceso/);
   await click(p.locator('#calls'),'□');
   await banner.click();
   assert.match(await p.innerText('dialog'),/Falta gestionar el acceso/);
   await click(p.locator('dialog'),'×');
   assert.ok(await banner.isVisible());
   await click(p.locator('#calls'),'−');
   await ask('112','Solicito bomberos para abrir acceso a la unidad móvil.');
   assert.equal(await p.evaluate(()=>s.jobs[1].kind),'Bomberos');
   assert.equal(await banner.count(),0);
   await p.evaluate(()=>tick(540));
   assert.ok(await p.evaluate(()=>!P(0).inside&&s.jobs[1].state==='En portal'));
   await p.evaluate(()=>tick(120));
   assert.ok(await p.evaluate(()=>P(0).openedByFire&&!P(0).inside));
   await p.evaluate(()=>{tick(90);draw()});
   assert.ok(await p.evaluate(()=>P(0).inside&&!P(0).care&&s.jobs[0].state==='En vivienda'));
  }
  if(alias==='BB'){
   await click(p,'Contactos y recursos');
   await click(p.locator('dialog tr').filter({hasText:'112'}),'Solicitar');
   const field=p.locator('dialog [name=msg]');
   await field.fill('Necesitamos ayuda.');
   await click(p,'Transmitir');
   await p.getByText('Requiere aclaración',{exact:false}).first().waitFor({state:'attached'});
   await click(p.locator('dialog'),'×');
   const banner=p.locator('#requests button');
   assert.match(await banner.innerText(),/112.*Aclaración/);
   await banner.click();
   await field.fill('Caída con dolor de cadera. No puede levantarse.');
   await click(p,'Transmitir');
   await p.waitForFunction(()=>!dlg.open);
   assert.equal(await banner.count(),0);
   await p.evaluate(()=>{tick(250);draw()});
   assert.match(await banner.innerText(),/112.*Demora/);
   await click(p,'Contactos y recursos');
   await click(p.locator('dialog tr').filter({hasText:'UM-02'}),'Solicitar');
   await field.fill('Buenos días.');
   await click(p,'Transmitir');
   await p.locator('dialog .requestRow').waitFor();
   await click(p.locator('dialog'),'×');
   assert.match(await banner.innerText(),/UM-02.*Aclaración.*[+]1/);
   await banner.click();
   assert.equal(await p.locator('dialog .requestRow').count(),2);
   await click(p.locator('dialog'),'UM-02 · VN-041');
   await field.fill('Necesitamos apoyo para abrir la puerta de la vivienda.');
   await click(p,'Transmitir');
   await p.waitForFunction(()=>!dlg.open);
   assert.match(await banner.innerText(),/112.*Demora/);
   await banner.click();
   assert.equal(await field.inputValue(),'');
   assert.match(await p.innerText('dialog'),/Caída con dolor/);
   await field.fill('Sigue consciente.');
   await click(p.locator('dialog'),'×');
   await click(p,'Emergencias · 112');
   assert.equal(await field.inputValue(),'Sigue consciente.');
   await click(p,'Transmitir');
   await click(p,'Emergencias · 112');
   assert.equal(await field.inputValue(),'');
   assert.equal(await banner.count(),0);
   await click(p.locator('dialog'),'×');
  }
  if(alias==='AA'){
   await p.fill('#speech','Mensaje al terminal');
   await click(p,'Contactos y recursos');
   await click(p.locator('dialog'),'Llamar');
   await p.selectOption('dialog [name=purpose]','Aviso');
   await p.fill('dialog [name=msg]','Elena, estamos atendiendo a su madre.');
   await click(p,'Marcar');
   await p.fill('#speech','Mensaje por teléfono');
   await click(p,'Terminal · Carmen Vega Martín');
   assert.equal(await p.inputValue('#speech'),'Mensaje al terminal');
   await click(p,'Teléfono · Elena Vega');
   assert.equal(await p.inputValue('#speech'),'Mensaje por teléfono');
   assert.equal(await p.evaluate(()=>s.calls.filter(c=>!c.end).length),2);
   await click(p,'Preparar cierre');await click(p,'Finalizar comunicación');
   await p.selectOption('dialog [name=resultado]','Comunicación realizada');
   await p.fill('dialog [name=summary]','Aviso recibido.');
   await click(p,'Guardar informe');
   await p.waitForFunction(()=>live()?.incoming&&!dlg.open);
   assert.equal(await p.inputValue('#speech'),'Mensaje al terminal');
  }
  if(alias==='AA'){await click(p,'Sesión');await click(p,'Finalizar y revisar');await click(p,'Terminar y evaluar')}
  else await click(p,'Revisar y entregar');
  assert.ok(await p.locator('#submission').evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
  await click(p,'Entregar al docente');await p.getByText('Entregado',{exact:true}).waitFor();
  console.log(alias,'acceso, aislamiento, recuperación y entrega OK');
 }));
 for(const a of records()){
  assert.ok(!a.draft&&a.submission.puesto.assessment.skills.length);
  await teacher.goto(base+'/review?id='+a.id);
  const resumen=await teacher.locator('details.intervencion').allTextContents();
  assert.ok(resumen.some(x=>x.includes('INT-')&&x.includes('Presentación')));
  if(a.studentLabel==='AA')assert.ok(resumen.some(x=>x.includes('Vivienda')&&x.includes('Contactos')));
  if(a.studentLabel==='CC')assert.ok(resumen.some(x=>x.includes('Bomberos')&&x.includes('UM-02')&&x.includes('Sanitaria')));
  if(a.studentLabel==='DD')assert.ok(resumen.some(x=>x.includes('Agenda y seguimiento')&&x.includes('Se felicita al titular')&&x.includes('Planes de la persona')&&x.includes('Realizada')));
  const calidad=teacher.locator('details').filter({has:teacher.locator('summary',{hasText:'Calidad de la comunicación'})}).last();
  assert.match(await calidad.textContent(),/Acertado · Presentación/);
  assert.ok((await calidad.textContent()).includes('soy '+a.studentLabel+' de teleasistencia'));
  assert.ok((await teacher.textContent('body')).includes('soy '+a.studentLabel+' de teleasistencia'));
  assert.equal((await teacher.textContent('body')).includes('Anotación reservada'),a.studentLabel==='AA');
  if(a.studentLabel==='DD')assert.match(await teacher.textContent('body'),/Valoración de agenda/);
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
 await browser?.close();await app?.close();server?.closeAllConnections();server?.close();rmSync(folder,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
