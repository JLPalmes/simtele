'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC4.html')).href
async function comprobar(){
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
  const errores=[],red=[]
  p.on('pageerror',e=>errores.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))red.push(r.url())})
  p.setDefaultTimeout(6000)
  await p.goto(url)
  const marco=p.frameLocator('iframe')
  const click=name=>marco.getByRole('button',{name,exact:true}).first().click()
  async function decir(texto){
    await marco.locator('#speech').fill(texto)
    await click('Enviar')
    return marco.locator('#chat span').last().innerText()
  }
  const apoyo=['Le escucho.','Me quedo en línea con usted.','Tómese su tiempo.','Le estoy escuchando.','Sigo aquí con usted.','Comprendo su preocupación.']
  for(const dolor of [false,true]){
    const respuestas=new Set()
    let control
    for(const [j,frase] of apoyo.entries()){
      await p.selectOption('#caso','P2-0')
      await p.locator('[value='+(j%2?'autonoma':'guiada')+']').check()
      await p.click('#empezar')
      await click('Atender')
      await decir(j%2?'Teleasistencia, le habla Ana. ¿Qué ha pasado?':'Soy Ana de teleasistencia. ¿Qué ha pasado?')
      respuestas.add(await decir('¿Qué le preocupa más ahora mismo?'))
      if(dolor)await decir('¿Dónde le duele?')
      await decir(frase)
      await click('Revisar turno')
      await click('Autoevaluación');await click('Ver análisis')
      const panel=marco.locator('dialog[open] .formativa')
      const texto=await panel.innerText()
      assert.match(texto,/Presentación/)
      assert.match(texto,/Escucha y acompañamiento/)
      assert.ok(texto.includes(frase))
      if(dolor)assert.match(texto,/cadera derecha/)
      else assert.match(texto,/No se han detectado riesgos críticos/)
      const pistas=await panel.locator('ol li').allTextContents()
      assert.ok(pistas.length>0&&pistas.length<=3)
      if(dolor)assert.match(pistas[0],/pedir ayuda/)
      await click('Guardar en historial')
      await p.waitForSelector('#inicio')
      const resultado=await p.evaluate(()=>perfil.intentos.at(-1).resultado)
      assert.equal(resultado.riesgos,Number(dolor))
      control??={resultado,pistas}
      assert.deepEqual({resultado,pistas},control)
    }
    assert.equal(respuestas.size,6)
    console.log('Seis estilos, dolor',dolor,control.resultado)
  }
  await p.locator('#historia article button').first().click()
  await marco.locator('.formativa').waitFor()
  assert.equal(await marco.getByText('Guardar en historial',{exact:true}).count(),0)
  assert.deepEqual(errores,[])
  assert.deepEqual(red,[])
  console.log('12 intentos, evidencias, historial y aislamiento OK')
 }finally{await browser.close()}
}
comprobar().catch(e=>{console.error(e);process.exitCode=1})
