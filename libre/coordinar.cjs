'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC3.html')).href
async function revisar(){
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  const errores=[],totales={}
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errores.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errores.push(r.url())})
  await p.goto(url)
  const ids=await p.evaluate(()=>catalogo.map(c=>c.id))
  assert.equal(ids.length,76)
  for(const [k,id] of ids.entries()){
   await p.evaluate(({id,k})=>abrir({caso:id,guiada:k%2===0,fecha:Date.now()}),{id,k})
   await p.waitForFunction(()=>activo?.state)
   try{
    const cuenta=await p.frames()[1].evaluate(async()=>{
     const contar={},ok=(v,t)=>{if(!v)throw Error(t)}
     const sumar=k=>contar[k]=(contar[k]||0)+1
     for(let i=0;i<15&&!s.queue.length&&(!task()||task().due>s.t);i++)jump(task()?.due)
     if(s.queue.length)answer(s.queue[0].seq)
     else dial()
     const id=live().p,base=structuredClone(s)
     // Cada rama parte del mismo expediente y reloj, sin acumular movilizaciones.
     function reiniciar(){
      dlg.close();s=structuredClone(base);draw()
      return P(id)
     }
     async function decir(t){
      $('#speech').value=t;await send({preventDefault(){}})
      const respuesta=live().chat.at(-1)[1]
      ok(!/Le escucho. ¿Qué necesita|Sin confirmar. Llaves/.test(respuesta),respuesta)
      return respuesta
     }
     for(const [i,h] of P(id).contacts.entries()){
      for(const purpose of ['Aviso','Consulta de acceso','Solicitar desplazamiento','Comprobar situación']){
       if(h.access==='Solo portal'&&!['Consulta de acceso','Solicitar desplazamiento'].includes(purpose))continue
       const persona=reiniciar()
       contact(id,i)
       const msg=purpose==='Consulta de acceso'?'¿Tiene llaves?':purpose==='Solicitar desplazamiento'?'Vaya al domicilio, por favor.':'Llamamos de teleasistencia.'
       const error=await modalFn({purpose,msg})
       ok(!error,error)
       const a=live()
       ok(a.contact===i,'Sin llamada')
       if(a.ringing){tick(65);ok(!persona.family,'Ausencia');sumar('noDisponible');continue}
       if(persona.confirmed){sumar('bienestar');continue}
       if(purpose!=='Solicitar desplazamiento'){
        ok(!persona.arriving&&!a.horaPortal,'Salida sin petición')
        await decir('No vaya al domicilio todavía.')
        ok(!persona.arriving&&!a.horaPortal,'Negación')
        if(purpose==='Aviso'){
         await decir('¿Tiene llaves?')
         await decir('Sí, por favor.')
         ok(persona.arriving||a.horaPortal,'No reconoce confirmación')
        }else await decir('¿Puede desplazarse al domicilio?')
       }
       await decir('Necesito que vaya al domicilio.')
       const eta=await decir('¿Cuánto tardará?')
       ok(/minutos/.test(eta),eta)
       ok(s.events.filter(e=>['arrives','contactoPortal'].includes(e.type)).length===1,'Desplazamiento duplicado')
       tick(2410)
       const entrada=h.has==='Propias'&&h.access==='Vivienda'||persona.uid==='SIM-1001'&&i===0
       ok(!!persona.family===entrada,'Acceso indebido '+h.name)
       ok(entrada||a.enPortal,'Sin llegada')
       sumar(entrada?'conLlaves':'soloPortal')
      }
     }
     const mensajes={'UM-02':'Acudan al domicilio para atender la alarma','112':'Caída con dolor. No puede levantarse.','Bomberos':'Solicito apertura de puerta','Servicio técnico':'Fallo del terminal, revisen el audio','Supervisión':'Necesito revisar la coordinación de la intervención'}
     for(const [tipo,msg] of Object.entries(mensajes)){
      const persona=reiniciar()
      jobForm(null,tipo)
      const transmitir=texto=>modalFn({msg:texto,portal:persona.portal})
      await transmitir('No envíen ningún recurso.')
      ok(!s.jobs.length,'Negación ignorada '+tipo)
      if(tipo==='UM-02'||tipo==='112'){
       await transmitir(tipo==='112'?'Solicito asistencia.':'¿Disponen de llaves?')
       ok(s.jobs[0]?.question,'Sin aclaración '+tipo)
      }
      const error=await transmitir(msg)
      ok(!error,error)
      const j=s.jobs.find(j=>j.kind===tipo)
      ok(j&&!j.question,'Solicitud '+tipo+' '+j?.question)
      tick(100)
      ok(!!j.confirmed,'Sin confirmar '+tipo)
      tick(1050)
      if(tipo==='Bomberos')ok(persona.openedByFire,'Sin apertura')
      if(tipo==='Supervisión')ok(j.state==='Finalizado','Sin acuse')
      if(tipo==='Servicio técnico'){tick(850);ok(persona.fixed,'Sin reparación')}
      if(tipo==='112'||tipo==='UM-02')ok(j.state==='En portal'&&!persona.inside,'Entrada sin acceso '+j.state)
      if(tipo==='UM-02'){
       jobForm(null,'Bomberos')
       await transmitir('Solicito apertura de la puerta')
       tick(800)
       ok(persona.openedByFire&&persona.inside&&j.state==='En vivienda','Falta entrada tras apertura')
       sumar('entradaCoordinada')
      }
      sumar(tipo)
     }
     reiniciar();save()
     return contar
    })
    for(const [tipo,n] of Object.entries(cuenta))totales[tipo]=(totales[tipo]||0)+n
   }catch(e){console.error(id);throw e}
   await p.click('#salir');await p.waitForSelector('#inicio')
  }
  assert.deepEqual(errores,[])
  console.log(process.argv[2],ids.length,totales)
 }finally{await browser.close()}
}
revisar().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
