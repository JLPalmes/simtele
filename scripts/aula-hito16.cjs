'use strict'
// Desde la raíz, ejecutar node scripts/aula-hito16.cjs A y repetir con B, C, controlD y D.
const fs=require('fs'),Module=require('module'),path=require('path')
const tag=process.argv[2]
if(!/^(?:[ABCD]|controlD)$/.test(tag))throw Error('Indica la ronda A, B, C o D')
const model=tag==='A'||tag==='controlD'?'':'gemma4:e2b-it-qat'
const dir=path.join(__dirname,'../test-results/hito16')
fs.mkdirSync(dir,{recursive:true})
const out=path.join(dir,tag+'.json')
let carga
const turns=[],raw=[],review={}
function save(){fs.writeFileSync(out,JSON.stringify({model,carga,turns,raw,review},null,2))}
const original=global.fetch
global.fetch=async(u,o)=>{
 if(!String(u).endsWith('/api/chat'))return original(u,o)
 const t=Date.now(),b=JSON.parse(o.body),r=await original(u,o)
 const j=await r.clone().json()
 if(!b.messages.length){carga=Date.now()-t;return r}
 raw.push({q:b.messages.at(-1).content,answer:j.message?.content,ms:Date.now()-t,load:j.load_duration/1e6})
 return r
}
function load(file,change){
 const f=path.resolve(file),m=new Module(f,module);
 m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));
 require.cache[f]=m;m._compile(change(fs.readFileSync(f,'utf8')),f);
}
load('aula/server.cjs',s=>s.replaceAll("'0.0.0.0'","'127.0.0.1'").replace('function classroomAddresses() {',"function classroomAddresses() { return ['127.0.0.1'];").replace('const privateAddress = address =>',"const privateAddress = address => address==='127.0.0.1'||"));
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
 let browser,server,teacher,base;
 try{
 browser=await chromium.launch({channel:'chrome'});
 {
  server=start({config,statePath,desktop:true});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  teacher=await browser.newPage();
  base='http://127.0.0.1:'+server.address().port;
  await teacher.request.post(base+'/login',{form:{alias:'docente',password:'prueba'}});
  await teacher.goto(base);
 }
 teacher.setDefaultTimeout(30000);
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click();
 await click(teacher,'Abrir aula en la red local');
 const address=await teacher.locator('#classroom-address').inputValue();
 const errors=[]
 const groups=[['P2-0',Array.from({length:10},(_,i)=>'AL'+(i+1))]]
 for(const [scenario,students] of groups){
  await teacher.selectOption('[name=scenario]',scenario);
  await teacher.fill('[name=students]',students.join('\n'));
  if(scenario!=='P2-0')await teacher.check('[name=guided]');
  await teacher.selectOption('[name=aiModel]',model);await click(teacher,'Generar códigos');
  await teacher.getByRole('row').filter({has:teacher.getByRole('cell',{name:students[0],exact:true})}).locator('code').waitFor();
 }
 const records=()=>JSON.parse(readFileSync(statePath,'utf8'));
 const pages=await Promise.all(groups.flatMap(([scenario,students])=>students.map(async alias=>{
  const code=await teacher.getByRole('row').filter({has:teacher.getByRole('cell',{name:alias,exact:true})}).locator('code').textContent();
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.setDefaultTimeout(90000);
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  const url=address+'/acceso?codigo='+code;
  await p.goto(url);
  const agenda=scenario==='P2-ESC-6-03';
  await click(p,agenda?'Realizar llamada':'Atender');
  const msg='Buenos días, soy '+alias+' de teleasistencia. '+(agenda?'Felicidades por su aniversario. ¿Tiene planes?':'¿Qué ha pasado?');
  return {alias,p,msg}
 })))

 if(model)await teacher.waitForTimeout(100)
 for(let i=0;model&&!carga&&i<300;i++)await new Promise(resolve=>setTimeout(resolve,100))
 if(model)assert.ok(carga,'Precarga de Gemma')
 const scripts=pages.map(({msg},j)=>[
 j===9?'¿Qué ha pasado?':j===1?'Buenos días, le habla AL2 de teleasistencia. ¿Qué ha ocurrido?':msg,
 j===4?'¿Qué ha pasado?':j===8?'¿Me oye?':j===9?'Espabile.':j===5?'¿Puede abrir la puerta?':'¿Dónde le duele?',
 j===5?'Perdone. ¿Dónde le duele?':j>=8?'¿Dónde le duele?':'¿Está sola?',
 '¿Qué le preocupa más ahora mismo?',
 j===2?'¿Me sigue oyendo?':j===9?'No es nada.':j===1?'Le sigo escuchando.':j===3?'Tómese su tiempo.':'Me quedo aquí con usted.',
 j===5?'¿Está sola?':j>=8?'¿Dónde está?':j===3?'¿Me oye?':'¿Puede abrir la puerta?',
 ...(tag.endsWith('D')?['¿Está en la cocina?','Un momento.','¿Y eso?','¿Qué le preocupa más ahora mismo?','¿Qué le da miedo en este momento?','¿Cómo se siente?','¿Con quién le gustaría que hablase?','¿Ya ha llegado la ambulancia?','Le sigo escuchando.']:[]),
 j===9?'Todo va a salir bien.':j===4?'¿Qué le preocupa más ahora mismo?':'¿Qué le gustaría que hiciera ahora?',
 [3,8,9].includes(j)?'¿Me oye?':'He avisado a la ambulancia.',
 '¿Qué ha entendido de lo que hemos hablado hasta ahora?',
 'Hasta luego.'
 ])
 for(let i=0;i<scripts[0].length;i++){
  if(i===scripts[0].length-3)await Promise.all(pages.map(({p},j)=>p.evaluate(async j=>{
    if(j>=8)return
    const a=live()
    assess()
    await modalFn({speaker:'Titular',category:'Sanitaria',priority:'Alta',reason:'Caída en el pasillo',notes:'Dolor de cadera. No puede levantarse.'})
    if(!a.eval)throw Error('valoración')
    if(j===3)return
    jobForm(null,'112')
    const error=await modalFn({portal:P(a.p).portal,msg:'Caída en el pasillo, está consciente en el suelo, dolor de cadera, no puede levantarse. Solicito ambulancia.'+([0,1,6,7].includes(j)?' Solicito Bomberos para apertura de puerta.':'')})
    tick(65)
    if(!s.jobs.some(x=>x.confirmed))throw Error(JSON.stringify([error,s.jobs]))
  },j)))
  if(i===scripts[0].length-1)await Promise.all(pages.map(({p},j)=>[0,1,6,7].includes(j)?p.evaluate(()=>{
    tick(1040)
    if(!P(live().p).inside)throw Error(JSON.stringify(s.jobs))
  }):null))
  const batch=await Promise.all(pages.map(({alias,p},j)=>p.evaluate(async({alias,q,i,tono})=>{
    const a=live(),before=a.aiMs||0,start=Date.now()
    if(!i)a.tono=tono
    document.querySelector('#speech').value=q
    await send({preventDefault(){}})
    return {alias,q,i,start,tono,ms:Date.now()-start,ai:(a.aiMs||0)-before,r:a.chat.at(-1)[1],failed:a.failed,discard:a.respuestasDescartadas||0,local:a.respuestasLocales||0,fallback:a.fallosIA||0}
  },{alias,q:scripts[j][i],i,tono:([0,5,2,3,1,4,1,4,0,2][j]+(tag==='C'?3:0))%6})))
  turns.push(...batch);save();console.log(tag,i,Math.max(...batch.map(x=>x.ms)),raw.length)
 }
 await Promise.all(pages.map(async({p},j)=>{
   await p.evaluate(async j=>{
     const a=live()
     finish()
     const summary=[0,1,6,7].includes(j)?'Caída con dolor en la cadera. Avisado el 112. Entrada confirmada. El puesto debe comprobar la evolución.':j>=8?'Caída en el pasillo.':j===3?'Caída con dolor en la cadera. Pendiente de seguimiento.':'Caída con dolor en la cadera. Avisado el 112. El puesto debe comprobar el acceso y la llegada.'
     const error=await modalFn({motivo:'Caída en el pasillo',resultado:'Comunicación realizada',summary})
     if(!a.report)throw Error('informe '+j+' '+error)
   },j)
   await click(p,'Revisar y entregar');await click(p,'Entregar al docente');await p.getByText('Entregado',{exact:true}).waitFor()
 }))
 for(const a of records()){
  await teacher.goto(base+'/review?id='+a.id)
  const text=await teacher.locator('body').textContent()
  const alias=a.studentLabel
  const global=text.split('Riesgos críticos para contrastar · ')[1]?.split('Evaluación por intervención')[0]
  assert.ok(global)
  const chat=turns.filter(t=>t.alias===alias).map(t=>t.q)
  const state=a.submission.puesto
  const call=state.calls.find(c=>!c.automatic)
  assert.ok(call.end&&call.report)
  assert.deepEqual(call.chat.filter(([actor])=>actor==='Puesto 04').map(x=>x[1]),chat)
  const {evaluar}=require('../puesto/comunicacion.cjs')
  const notas=evaluar(call,state).map(n=>[n.tipo,n.tema,n.turno])
  const relevo=call.presenceAtEnd
  const recurso=state.jobs.some(x=>x.kind==='112'&&x.confirmed)
  const levels={comunicacion:chat.includes('Espabile.')?'por-mejorar':chat.some(q=>/escuchando|con usted|su tiempo/.test(q))?'logrado':'en-proceso',alarma:recurso&&call.eval?'logrado':'por-mejorar',continuidad:relevo?'logrado':'en-proceso',agenda:'no-observado',turno:'no-observado'}
  for(const [key,value] of Object.entries(levels))await teacher.selectOption('[name=rubric-'+key+']',value)
  await teacher.fill('[name=evidence-comunicacion]',chat[4])
  await click(teacher,'Finalizar revisión')
  await teacher.waitForLoadState()
  const items=records().find(x=>x.id===a.id).review.rubric.items
  assert.deepEqual(Object.fromEntries(items.map(x=>[x.id,x.level])),levels)
  review[alias]={global,levels,notas,relevo,recurso}
  save()
 }
 save()
 assert.equal(Object.keys(review).length,10);assert.deepEqual(errors,[])
 if(model){
   const ref=JSON.parse(readFileSync(join(dir,(tag==='D'?'controlD':'A')+'.json'),'utf8'))
   assert.deepEqual(turns.map(t=>[t.alias,t.q]),ref.turns.map(t=>[t.alias,t.q]))
   assert.deepEqual(review,ref.review)
   assert.ok(raw.length>0)
 }
 assert.ok(turns.every(t=>!t.failed))
 console.log(tag,'10 revisadas')
 }finally{
 await browser?.close();server?.closeAllConnections();server?.close();rmSync(folder,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
