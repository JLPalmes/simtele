'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const url=version=>require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-'+version+'.html')).href
const rc='2.0.0',canal=process.argv[2]||'chrome'
async function auditar(){
 const browser=await chromium.launch({channel:canal})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1024,height:768}})
 const errores=[]
 p.setDefaultTimeout(7500)
 p.on('pageerror',e=>errores.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith('file:'))errores.push(r.url())})
 await p.goto(url(rc))
 const catalogo=await p.evaluate(()=>catalogo)
 async function nuevo(alias){
  await p.click('#nuevo');await p.fill('#alias',alias);await p.click('#aceptar')
 }
 async function intento(id,frases,guiada=true,reflexion=''){
  await p.evaluate(({id,guiada})=>abrir({caso:id,guiada,fecha:Date.now()}),{id,guiada})
  await p.waitForFunction(()=>activo?.state)
  const frame=p.frames()[1]
  const datos=await frame.evaluate(async({frases,reflexion})=>{
   for(let i=0;i<15&&!s.queue.length&&(!task()||task().due>s.t);i++)jump(task()?.due)
   if(s.queue.length)answer(s.queue[0].seq)
   else dial()
   const a=live()
   if(!a)throw Error('Sin canal '+document.body.innerText.slice(0,200))
   const replicas=[]
   if(P(a.p).scenario==='consulta'){
    const plan=homeHours(P(a.p))
    if(plan)frases.splice(1,0,'La ayuda viene '+plan.days.map(d=>['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d]).join(' y ')+' de '+plan.from+' a '+plan.to+'.')
   }
   for(const v of frases){
    if(!$('#speech'))break
    $('#speech').value=v;await send({preventDefault(){}})
    replicas.push(a.chat.at(-1)[1])
   }
   finish()
   const form=dlg.querySelector('form')
   if(!form)throw Error('Sin formulario '+dlg.innerText.slice(0,100))
   const campos=form.elements
   campos.motivo.value||='Comprobación de alarma'
   campos.summary.value='Revisión de la comunicación con el terminal. Pendiente de seguimiento.'
   campos.resultado.value||=a.spoken?'Comunicación realizada':'Sin respuesta'
   await submitData({target:form,preventDefault(){}},modalFn)
   if(!a.report)throw Error('Informe '+dlg.innerText.slice(-250))
   openReview();deliver()
   if(reflexion){
    const t=dlg.querySelector('textarea')
    t.value=reflexion;t.dispatchEvent(new Event('input',{bubbles:true}))
   }
   analizar()
   if(!dlg.querySelector('.formativa')||!dlg.innerText.includes(reflexion))throw Error('Sin análisis')
   const consejos=Array.from(dlg.querySelectorAll('.formativa ol li'),li=>li.innerText)
   archivar()
   return {replicas,consejos,canal:a.attempt}
  },{frases,reflexion})
  await p.waitForSelector('#inicio')
  const intento=await p.evaluate(()=>{const i=perfil.intentos.at(-1);return {resultado:i.resultado,estilo:i.estilo,nota:i.state.reflexiones?.[0]}})
  assert.ok(intento.resultado,id)
  if(reflexion)assert.equal(intento.nota,reflexion)
  return {...datos,...intento}
 }
 const inicio='Soy Ana de teleasistencia. ¿Qué ha pasado?'
 const extra={'ESC-8-05':['¿Quién está con usted?',/vecina/],'ESC-8-08':['¿Quién le ha ayudado?',/vive conmigo/],'ESC-3-07':['¿Dónde está?',/casa/],'ESC-3-08':['Le escucho.',/momento/],'ESC-8-01':['Voy a hablar despacio.',/bajito/],'ESC-8-02':['Le escucho.',/ruido/],'ESC-8-06':['¿Puede hablar a solas?',/ahora/]}
 async function recorridos(){
  let conDialogo=0,fallos=[]
  for(const [k,c] of catalogo.entries()){
   const prueba=extra[c.profile]
   try{
    const r=await intento(c.id,[inicio,prueba?.[0]||'Le escucho.','Gracias, hasta luego.'],k%2===0,'Revisaré la llamada '+k)
    if(r.replicas.length)conDialogo++
    else{
     assert.ok(['Sin respuesta','Comunica','Fallo técnico'].includes(r.canal))
     console.log(c.id,r.canal)
    }
    if(prueba)assert.match(r.replicas[1],prueba[1])
   }catch(e){console.error(c.id,e.message.slice(0,320));fallos.push(c.id);await p.reload()}
  }
  assert.deepEqual(fallos,[])
  await p.reload()
  await p.click('#historia button')
  await p.frameLocator('iframe').locator('.reflexion').filter({hasText:'Revisaré la llamada 75'}).waitFor()
  await p.click('#salir')
  assert.equal(await p.locator('#historia article').count(),76)
  assert.equal(await p.evaluate(()=>pendientes.size),0)
  console.log('76 prácticas seguidas, con informe e historial tras recargar. Con diálogo escrito',conDialogo)
 }
 async function equidad(){
  const perfiles=[[inicio],[inicio,'Le escucho.','¿Dónde se encuentra?'],['Me quedo en línea con usted.','Tómese su tiempo.'],[inicio,'¿Dónde se encuentra?'],[inicio,'Espabile.','Disculpe, tómese su tiempo.']]
  for(const [k,frases] of perfiles.entries()){
   await nuevo('Grupo '+k)
   for(const dolor of [false,true]){
    let control
    for(const guiada of [true,false]){
     for(let j=0;j<6;j++){
      const r=await intento('P2-0',[...frases,'¿Qué le preocupa más ahora mismo?',...(dolor?['¿Dónde le duele?']:[])],guiada)
      assert.equal(r.estilo,j)
      assert.equal(r.resultado.riesgos,Number(dolor))
      if(k===4)assert.equal(r.resultado.evidencias['Escucha activa'],'Rectificado')
      const valor=[r.resultado,r.consejos]
      control??=valor
      assert.deepEqual(valor,control)
     }
    }
   }
   console.log('24 comparaciones OK',k)
  }
 }
 async function copias(){
  for(const v of ['2-beta-1','2-PL-15','2-PL-16','2.0.0-RC1','2.0.0-RC2','2.0.0-RC3','2.0.0-RC4',rc]){
   await p.goto(url(v))
   await nuevo('Origen '+v)
   await p.selectOption('#caso','P2-0');await p.click('#empezar')
   const m=p.frameLocator('iframe'),click=name=>m.getByRole('button',{name,exact:true}).first().click()
   await click('Atender');await m.locator('#speech').fill(inicio);await click('Enviar')
   await click('Revisar turno');await click('Autoevaluación')
   if(v===rc||v.includes('RC'))await click('Ver análisis')
   await click('Guardar en historial');await p.waitForSelector('#inicio')
   const descarga=p.waitForEvent('download');await p.click('#exportar')
   const data=fs.readFileSync(await (await descarga).path(),'utf8')
   const original=JSON.parse(data).datos.intentos[0].resultado
   await p.goto(url(rc))
   for(let j=0;j<5;j++){
    const archivo=j===0?data.replace('Origen','Rotura'):j===1?data.slice(0,100):data
    const n=await p.locator('#perfil option').count()
    await p.evaluate(()=>document.getElementById('aviso').textContent='')
    await p.setInputFiles('#archivo',{name:'perfil.json',mimeType:'application/json',buffer:Buffer.from(archivo)})
    if(j<2)await p.waitForSelector('#aviso:not(:empty)')
    else{
     await p.fill('#alias','Recuperado '+v+' '+j);await p.click('#aceptar')
     assert.deepEqual(await p.evaluate(()=>perfil.intentos[0].resultado),original)
     await p.click('#historia button');await m.locator('.formativa').waitFor();await p.click('#salir')
    }
    assert.equal(await p.locator('#perfil option').count(),n+Number(j>=2))
   }
   console.log(v,'5 pruebas de copias OK')
  }
 }
 async function interfaz(){
  await nuevo('Teclado')
  await p.setViewportSize({width:390,height:800})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.focus('#guia summary');await p.keyboard.press('Enter')
  assert.ok(await p.locator('#guia').evaluate(n=>n.open))
  await p.selectOption('#nivel','Inicial');await p.selectOption('#area','Objetivo de agenda')
  await p.selectOption('#situacion','Pendiente')
  assert.equal(await p.locator('#caso option').count(),12)
  await p.click('#balance summary')
  assert.equal(await p.locator('#competencias li').filter({hasText:'Sin datos suficientes'}).count(),8)
  await p.locator('#competencias li').filter({hasText:'Escucha activa'}).locator('button').click()
  assert.equal(await p.inputValue('#caso'),'P2-ESC-3-01')
  await p.setViewportSize({width:1024,height:768})
  await p.click('#empezar')
  const m=p.frameLocator('iframe'),click=name=>m.getByRole('button',{name,exact:true}).first().click()
  await click('Atender')
  await m.locator('#speech').fill(inicio);await click('Enviar')
  await click('Preparar cierre');await click('Finalizar comunicación')
  await m.locator('dialog form').waitFor()
  let advertencias=0
  p.on('dialog',async d=>{advertencias++;await d.dismiss()})
  await p.click('#salir')
  await p.waitForFunction(()=>document.querySelector('#sesion:not([hidden])'))
  await m.locator('dialog form').waitFor()
  await click('×')
  assert.equal(advertencias,1)
  await p.click('#salir');await p.waitForSelector('#inicio')
  await p.selectOption('#situacion','En curso')
  assert.equal(await p.inputValue('#caso'),'P2-ESC-3-01')
  assert.match(await p.innerText('#guardado'),/Conviene/)
  const d=p.waitForEvent('download');await p.click('#exportar');await d
  assert.match(await p.innerText('#guardado'),/Última exportación/)
  await nuevo('Evolución')
  const comprobarNivel=async(area,esperado)=>{
   const li=p.locator('#competencias li').filter({hasText:area}).first()
   assert.equal(await li.locator('span').textContent(),esperado)
  }
  for(const n of [1,2]){
   await intento('P2-0',[inicio,'Espabile.','¿Dónde le duele?'])
   await comprobarNivel('Presentación',n===1?'Sin datos suficientes':'Consolidada')
   await comprobarNivel('Escucha activa',n===1?'Sin datos suficientes':'Necesita refuerzo')
   await comprobarNivel('Objetivo de agenda','Sin datos suficientes')
  }
  await intento('P2-0',[inicio,'Le escucho.'])
  await intento('P2-0',[inicio,'Le escucho.'])
  await comprobarNivel('Escucha activa','En progreso')
  await intento('P2-0',[inicio,'Le escucho.'])
  await comprobarNivel('Escucha activa','Consolidada')
  console.log('Evolución, refuerzo y consolidación OK')
  console.log('Guía, teclado, pantalla estrecha, filtros, sugerencias, formulario y copia OK')
 }
 const tareas={recorridos,equidad,copias,interfaz}
 for(const tarea of process.argv.slice(3).length?process.argv.slice(3):Object.keys(tareas))await tareas[tarea]()
 assert.deepEqual(errores,[])
 console.log(canal,'sin errores ni red')
 }finally{await browser.close()}
}
auditar().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
