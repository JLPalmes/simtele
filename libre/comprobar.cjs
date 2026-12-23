const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC1.html')).href
const channel=process.argv[2]||'chrome'
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'simtele-libre-'))
let ctx,p
const errors=[],requests=[]
async function iniciar(){
 ctx=await chromium.launchPersistentContext(dir,{channel,headless:true,offline:true,viewport:{width:1366,height:768}})
 ctx.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())})
 p=ctx.pages()[0]
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack?.slice(0,200))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 await p.goto(url)
 await p.waitForSelector('#caso option',{state:'attached'})
}
const frame=()=>p.frameLocator('iframe')
const click=label=>frame().getByRole('button',{name:label,exact:true}).first().click()
async function empezar(id){
 await p.selectOption('#caso',id)
 await p.click('#empezar')
 await p.getByText('Guardado local',{exact:true}).waitFor()
}
async function hablar(agenda=false){
 await click(agenda?'Realizar llamada':'Atender')
 await frame().locator('#speech').fill(agenda?'Felicidades por su aniversario. ¿Tiene planes?':'Buenos días, soy Ana de teleasistencia. ¿Qué ha pasado?')
 await click('Enviar')
 await frame().locator('#chat').filter({hasText:agenda?/familiares/:/suelo/}).waitFor()
}
async function archivar(){
 await click('Revisar turno');await click('Autoevaluación');await click('Ver análisis')
 await frame().locator('dialog').filter({hasText:/Riesgos críticos para contrastar/}).waitFor()
 if(process.env.SIMTELE_CAPTURAS)await p.screenshot({path:'test-results/hito14/revision.png'})
 await frame().getByText('Para tu próximo intento',{exact:true}).waitFor()
 await click('Guardar en historial')
 await p.waitForSelector('#inicio')
}
async function cargar(data){
 await p.setInputFiles('#archivo',{name:'perfil.json',mimeType:'application/json',buffer:Buffer.from(data)})
}
;(async()=>{
 try{
 await iniciar()
 assert.equal(await p.locator('#caso option').count(),76)
 if(process.env.SIMTELE_CAPTURAS)await p.screenshot({path:'test-results/hito14/inicio.png'})
 await p.click('#nuevo');await p.fill('#alias','Azul');await p.click('#aceptar')
 await empezar('P2-0');await hablar()
 await p.waitForFunction(()=>perfil.intentos[0]?.state.calls[0]?.chat.length>=3)
 await ctx.close();await iniciar()
 await p.click('#lista button')
 assert.match(await frame().locator('#chat').innerText(),/suelo/)
 await archivar()
 await empezar('P2-0');await hablar();await archivar()
 assert.match(await p.innerText('#progreso'),/Penúltimo/)
 await p.locator('#historia button').first().click()
 await frame().locator('dialog').filter({hasText:/Riesgos/}).waitFor()
 await p.click('#salir')
 await p.locator('[value=autonoma]').check()
 await empezar('P2-ESC-6-03');await hablar(true)
 await p.click('#salir')
 const file=p.waitForEvent('download')
 await p.click('#exportar')
 const data=fs.readFileSync(await (await file).path(),'utf8')
 assert.equal(JSON.parse(data).datos.intentos.length,3)
 await p.selectOption('#perfil',{label:'Práctica personal'})
 assert.equal(await p.locator('#historia article,#lista article').count(),0)
 for(const bad of ['{','{"format":"simtele-prototipo"}',data.replace('Azul','Rojo'),data.replace('"esquema":1','"esquema":9')]){
  await p.evaluate(()=>document.getElementById('aviso').textContent='')
  await cargar(bad);await p.waitForSelector('#aviso:not(:empty)')
  assert.equal(await p.locator('#perfil option').count(),2)
 }
 await cargar(data);await p.click('#aceptar')
 assert.equal(await p.locator('#historia article').count(),2)
 await p.click('#lista button')
 assert.match(await frame().locator('#chat').innerText(),/familiares/)
 await archivar()
 await p.selectOption('#perfil',{label:'Azul'})
 assert.equal(await p.locator('#historia article').count(),2)
 await empezar('P2-ESC-1-01');await hablar();await archivar()
 if(process.env.SIMTELE_CAPTURAS)await p.screenshot({path:'test-results/hito14/historial.png'})
 const ids=await p.locator('#caso option').evaluateAll(ns=>ns.map(n=>n.value))
 await p.click('#nuevo');await p.fill('#alias','Catálogo');await p.click('#aceptar')
 for(const id of ids){
  for(const modo of ['guiada','autonoma']){
   await p.locator('[value='+modo+']').check()
   await p.selectOption('#caso',id)
   await p.click('#empezar')
   await frame().locator('main section').first().waitFor()
   await p.waitForFunction(()=>activo?.state)
   assert.equal(await p.evaluate(()=>activo.state.mode),modo==='guiada'?'Guiada':'Autónoma')
   await p.click('#salir')
   await p.waitForSelector('#inicio')
  }
 }
 console.log('152 aperturas OK')
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('bloqueado')}}))
 await p.reload()
 await p.click('#empezar')
 await p.waitForSelector('#estado.warn')
 await hablar()
 const descarga=p.waitForEvent('download')
 await p.click('#copia')
 const sinAlmacen=JSON.parse(fs.readFileSync(await (await descarga).path(),'utf8'))
 assert.ok(sinAlmacen.datos.intentos[0].state.calls.length)
 console.log('Copia de emergencia sin almacenamiento OK')
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log(channel,'OK · cierre, recuperación, 3 casos, autoevaluación, historial, copia y aislamiento')
 }catch(e){console.log((await p?.locator('body').innerText({timeout:1500}).catch(()=>''))?.slice(0,260));throw e}
 finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message.slice(0,450),e.stack.split('\n').slice(-3));process.exitCode=1})
