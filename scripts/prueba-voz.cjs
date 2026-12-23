'use strict'
// Uso desde la raíz tras compilar Alumno en Windows x64: node scripts/prueba-voz.cjs 10
const fs=require('fs'),Module=require('module'),path=require('path')
const manual=process.argv.includes('--manual')
const tag='voz-'+(process.argv[2]||1)+(manual?'-manual':'')
const cantidad=Number(process.argv[2]||1)
if(!Number.isInteger(cantidad)||cantidad<1||cantidad>10)throw Error('Indica de 1 a 10 puestos')
const model='gemma4:e2b-it-qat'
const dir=path.join(__dirname,'../test-results/serie3')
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
const resources=path.resolve('dist/alumno/win-unpacked/resources')
process.resourcesPath=resources
// Reproducir el entorno de ejecución del instalable con la copia sin instalar.
load('escritorio/voz.cjs',s=>s.replace('windowsHide:true',"windowsHide:true,execPath:join(process.resourcesPath,'..','SIMTELE 3 Alumno.exe')"))
load('escritorio/alumno.cjs',s=>s.replace("const { app, BrowserWindow } = require('electron');","const app={isPackaged:true}").replace('module.exports={openStudent,allowMicrophone}', 'module.exports={localRelay}'))
const {localRelay}=require('../escritorio/alumno.cjs')
const relays=[]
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
 const groups=[['P2-0',Array.from({length:cantidad},(_,i)=>'AL'+(i+1))]]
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
  p.setDefaultTimeout(25000);
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,100))})
  p.on('response',r=>{if(r.status()===409)console.log('Conflicto',alias,new URLSearchParams(r.request().postData()).get('action'));if(cantidad===1&&r.url().includes('/voz-local/'))console.log(r.url().split('/').pop(),r.status())})
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  const relay=localRelay(new URL(address))
  relays.push(relay)
  relay.listen(0,'127.0.0.1')
  await once(relay,'listening')
  const url='http://127.0.0.1:'+relay.address().port+'/acceso?codigo='+code
  await p.goto(url);
  const agenda=scenario==='P2-ESC-6-03';
  await click(p,agenda?'Realizar llamada':'Atender');
  const msg='Buenos días, soy '+alias+' de teleasistencia. '+(agenda?'Felicidades por su aniversario. ¿Tiene planes?':'¿Qué ha pasado?');
  return {alias,p,msg}
 })))

 if(model)await teacher.waitForTimeout(100)
 for(let i=0;model&&!carga&&i<300;i++)await new Promise(resolve=>setTimeout(resolve,100))
 if(model)assert.ok(carga,'Precarga de Gemma')

 await Promise.all(pages.map(async({p,alias})=>{
   await p.locator('#micro3').waitFor({timeout:8000})
   await p.evaluate(async()=>{
     const r=await fetch('/voz-local/hablar',{method:'POST',body:JSON.stringify({texto:'¿Qué le preocupa más ahora mismo?',voz:0})})
     if(!r.ok)throw Error('Síntesis '+r.status)
     const data=await r.json()
     const pcm=new Float32Array(Uint8Array.from(atob(data.audio),c=>c.charCodeAt(0)).buffer)
     navigator.mediaDevices.getUserMedia=async()=>{
       const ctx=new AudioContext()
       await ctx.resume()
       const out=ctx.createMediaStreamDestination(),src=ctx.createBufferSource()
       src.buffer=ctx.createBuffer(1,pcm.length,data.sampleRate)
       src.buffer.copyToChannel(pcm,0)
       src.connect(out);src.start(ctx.currentTime+0.4)
       return out.stream
     }
   })
   await p.fill('#speech','Buenos días, soy '+alias+' de teleasistencia. ¿Qué ha pasado?')
   await p.locator('#talk button').click()
   await p.waitForFunction(()=>live().chat.at(-1)[1].includes('pasillo'))
   await p.selectOption('#modo3',{index:manual?0:1})
 }))
 await Promise.all(pages.map(async({p,alias})=>{
   const begin=Date.now()
   await p.click('#micro3')
   if(manual){await p.waitForTimeout(4200);await p.click('#micro3')}

   await p.waitForFunction(()=>/revise el texto/i.test(document.querySelector('#estado3')?.textContent),null,{timeout:60000})
   const q=await p.inputValue('#speech')
   const fin=Date.now()
   console.log(alias,q,fin-begin)
   assert.match(q,/preocupa/i)
   const respuesta=p.waitForResponse(r=>r.url().endsWith('/voz-local/hablar'))
   await p.locator('#talk button').click()
   const r=await respuesta
   assert.equal(r.status(),200)
   await p.waitForFunction(()=>document.querySelector('#estado3')?.textContent.includes('Reproduciendo'))
   const t=Date.now()
   const mensaje=await p.evaluate(()=>live().chat.at(-1)[1])
   turns.push({alias,q,mensaje,voz:t-fin,total:t-begin})
   console.log(alias,mensaje,t-fin)
   await p.click('#parar3')
   await click(p,'Revisar y entregar')
   await click(p,'Entregar al docente')
   await p.getByText('Entregado',{exact:true}).waitFor()
 }))
 for(const a of records()){
   const c=a.submission.puesto.calls[0]
   assert.ok(c.dictados===1&&c.esperaVozMs>0)
   assert.equal(c.chat.at(-2)[1],turns.find(t=>t.alias===a.studentLabel).q)
   review[a.studentLabel]=c.chat
 }
 save()
 assert.equal(turns.length,cantidad)
 assert.deepEqual(errors,[])
 }finally{
   for(const relay of relays){relay.close();relay.closeAllConnections()}
   await browser?.close();server?.closeAllConnections();server?.close()
   rmSync(folder,{recursive:true,force:true})
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
