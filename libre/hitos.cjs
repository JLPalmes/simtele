'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC4.html')).href
async function comprobar(){
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1024,height:768}})
  p.setDefaultTimeout(5000)
  const errores=[]
  p.on('pageerror',e=>errores.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errores.push(r.url())})
  await p.goto(url)
  await p.selectOption('#caso','P2-ESC-1-02')
  await p.click('#empezar')
  const m=p.frameLocator('iframe'),b=m.getByRole('button',{name:'Saltar al siguiente hito'})
  await m.getByRole('button',{name:'Atender',exact:true}).first().click()
  const f=p.frames()[1]
  assert.ok(await f.evaluate(()=>document.querySelector('#submission').getBoundingClientRect().right<=innerWidth))
  await b.click()
  await m.locator('#notice').filter({hasText:'No hay eventos'}).waitFor()
  await f.evaluate(async()=>{
   jobForm(null,'UM-02')
   await modalFn({msg:'Acuda al domicilio',portal:P(live().p).portal})
   contact(live().p,0)
   await modalFn({purpose:'Solicitar desplazamiento',msg:'Vaya a abrir la puerta'})
  })
  await m.locator('#speech').fill('Mensaje todavía sin enviar')
  for(const estado of ['En camino','Salida confirmada','En portal','Llegada al edificio confirmada','Acceso a la vivienda confirmado','En vivienda']){
   await b.click()
   const r=await f.evaluate(()=>[s.jobs[0].state,P(live().p).travel,s.skipped,s.speed])
   assert.ok(r.slice(0,2).includes(estado),JSON.stringify(r))
   assert.equal(r[3],6)
   assert.equal(await m.locator('#speech').inputValue(),'Mensaje todavía sin enviar')
   console.log(estado,r[2])
  }
  await p.click('#salir');await p.waitForSelector('#inicio')
  await p.reload();await p.click('#lista button')
  await b.waitFor()
  assert.ok(await p.frames()[1].evaluate(()=>s.jobs[0].state==='En vivienda'&&s.skipped>2200))
  await p.click('#salir');await p.waitForSelector('#inicio')
  await p.selectOption('#caso','P2-0');await p.click('#empezar');await b.waitFor()
  const turno=p.frames()[1]
  await turno.evaluate(()=>{
   s.tasks[0].state="Pendiente";s.tasks[0].due=s.t+100
   later(140,'alarm',7);later(140,'alarm',8)
  })
  await b.click()
  for(let n=0;n<10&&await turno.evaluate(()=>s.t<s.tasks[0].due);n++)await b.click()
  assert.ok(await turno.evaluate(()=>s.t>=s.tasks[0].due&&s.t<s.tasks[0].due+40))
  await b.click()
  for(let n=0;n<10&&await turno.evaluate(()=>s.t<s.tasks[0].due+40);n++)await b.click()
  assert.ok(await turno.evaluate(()=>[7,8].every(id=>s.queue.some(x=>x.p===id))))
  assert.deepEqual(errores,[])
  console.log('Agenda, alarmas simultáneas y recuperación OK')
 }finally{await browser.close()}
}
comprobar().catch(e=>{console.error(e);process.exitCode=1})
