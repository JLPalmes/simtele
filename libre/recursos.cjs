'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function prueba(){
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  const errores=[]
  p.on('pageerror',e=>errores.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errores.push(r.url())})
  p.setDefaultTimeout(5000)
  for(const version of ['2.0.0-RC1','2.0.0']){
   await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-'+version+'.html')).href)
   for(const orden of ['Acuda a domicilio','Acuda al domicilio por usuaria caída.','Atienda la alarma']){
    await p.selectOption('#caso','P2-ESC-1-02')
    await p.click('#empezar')
    await p.frameLocator('iframe').getByRole('button',{name:'Atender',exact:true}).first().click()
    const resultado=await p.frames()[1].evaluate(async ({orden,version})=>{
     const hablar=async texto=>{
      $('#speech').value=texto
      await send({preventDefault(){}})
      return live().chat.at(-1)[1]
     }
     await hablar('Soy Ana de teleasistencia. ¿Qué ha pasado?')
     const persona=P(live().p)
     if(persona.uid!=='SIM-1001')throw Error(persona.uid)
     jobForm(null,'UM-02')
     const transmitir=msg=>modalFn({msg,portal:persona.portal})
     await transmitir('Usuaria caída en el baño, no puede levantarse.')
     const j=s.jobs[0],previo=j.state
     if(version==='2.0.0'){
      await transmitir('No acuda a domicilio, no atienda la alarma todavía.')
      if(j.state!=='Requiere aclaración'||s.events.some(e=>e.type==='accept'))throw Error('Salida sin autorización')
     }
     await transmitir(orden)
     const estado=j.state
     dlg.close()
     contact(persona.id,0)
     const consulta=version==='2.0.0'&&orden==='Atienda la alarma'
     await modalFn({purpose:'Consulta de acceso',msg:consulta?'¿Tiene llaves de la vivienda?':'Su madre se ha caído y no se puede levantar, envío unidad móvil, pero necesitamos que nos abra.'})
     if(consulta){
      await hablar('No vaya a casa de su madre todavía.')
      if(persona.arriving||s.events.some(e=>e.type==='arrives'))throw Error('La consulta activó la salida')
     }
     const respuestas=[live().chat.at(-1)[1]]
     for(const texto of ['Necesito que vaya con su madre y abra la puerta','Acceso a la vivienda','que vaya a casa de su madre'])respuestas.push(await hablar(texto))
     const viajes=s.events.filter(e=>e.type==='arrives').length
     tick(61)
     const salida=j.state
     tick(540)
     const portal=[j.state,!!persona.inside,!!persona.family]
     tick(1800)
     const llegada=[!!persona.family,!!persona.inside]
     tick(100)
     return {previo,estado,respuestas,viajes,salida,portal,llegada,final:j.state,entrada:!!persona.inside}
    },{orden,version})
    console.log(version,orden,resultado.estado,resultado.viajes,resultado.final)
    assert.equal(resultado.previo,'Requiere aclaración')
    if(version==='2.0.0'){
     assert.equal(resultado.estado,'Solicitado')
     assert.equal(resultado.viajes,1)
     assert.equal(resultado.salida,'En camino')
     assert.deepEqual(resultado.portal,['En portal',false,false])
     assert.deepEqual(resultado.llegada,[true,false])
     assert.equal(resultado.entrada,true)
     assert.ok(!resultado.respuestas.some(t=>t.includes('Le escucho. ¿Qué necesita?')))
    }
    await p.click('#salir');await p.waitForSelector('#inicio')
   }
  }
  assert.deepEqual(errores,[])
 }finally{await browser.close()}
}
prueba().catch(e=>{console.error(e);process.exitCode=1})
