'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC3.html')).href
async function comprobar(){
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 try{
  const p=await browser.newPage({offline:true})
  const errores=[],red=[]
  p.on('pageerror',e=>errores.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))red.push(r.url())})
  p.setDefaultTimeout(5000)
  await p.goto(url)
  const marco=p.frameLocator('iframe')
  const click=name=>marco.getByRole('button',{name,exact:true}).first().click()
  async function iniciar(id){
    await p.selectOption('#caso',id)
    await p.click('#empezar')
    await click(id==='P2-ESC-6-03'?'Realizar llamada':'Atender')
  }
  async function salir(){await p.click('#salir');await p.waitForSelector('#inicio')}
  async function decir(texto,esperado){
    await marco.locator('#speech').fill(texto)
    await click('Enviar')
    const r=await marco.locator('#chat span').last().innerText()
    if(esperado)assert.match(r,esperado,texto+' → '+r)
    return r
  }
  const respuestas=new Set()
  for(let i=0;i<6;i++){
    await iniciar('P2-0')
    await decir('¿Qué ha pasado?',/pasillo/)
    await decir('¿Está en la cocina?',/No, estoy en el pasillo/)
    const q='¿Qué le preocupa más ahora mismo?'
    const primera=await decir(q,/levantar|suelo|pie/)
    respuestas.add(primera)
    assert.notEqual(await decir(q,/levantar|suelo|pie|incorpor/i),primera)
    await decir('¿Qué ha entendido?',/suelo.*pasillo/)
    const prisa=await decir('Espabile.')
    if(!i){
      await salir();await p.reload();await p.click('#lista button')
      assert.equal(await marco.locator('#chat span').last().innerText(),prisa)
      await p.waitForFunction(()=>activo.state.calls[0].dialogoLibre.animo==='presion')
    }
    const disculpa=await decir('Disculpe.')
    const escucha=await decir('Me quedo aquí con usted.')
    assert.notEqual(disculpa,escucha)
    console.log(i,primera,prisa,disculpa,escucha)
    await decir('Hasta luego.',/ayuda|colgar|suelo|alguien|hablando/i)
    await decir('Voy a avisar al 112.')
    await decir('¿Qué ha entendido de lo que hemos hablado hasta ahora?',/iba a|propuesta|pendiente/)
    await decir('Hasta luego.',/ha podido dar/)
    await decir('He avisado a la ambulancia.')
    await decir('¿Qué ha entendido?',/ocupado|aviso/)
    await decir('¿Ya ha llegado la ambulancia?',/no veo|no puedo confirmar/i)
    await decir('Hasta luego.',/Gracias por dar el aviso/)
    await decir('Rectifico, no he avisado al 112.')
    await decir('¿Qué ha entendido?',/pendiente/)
    await decir('Hasta luego.',/ayuda|colgar|suelo|alguien|hablando/i)
    await salir()
  }
  assert.equal(respuestas.size,6)
  await iniciar('P2-ESC-1-01')
  await decir('¿Qué ha pasado?',/baño/)
  await decir('¿Está en el dormitorio?',/No, estoy en el baño/)
  await decir('¿Hay algo que le dé miedo ahora?',/pierna/)
  await salir()
  await iniciar('P2-ESC-6-03')
  await decir('Felicidades por su aniversario. ¿Tiene planes?',/familia/)
  const q='¿Qué es lo que más ilusión le hace de esos planes?'
  const primera=await decir(q)
  assert.notEqual(await decir(q),primera)
  await decir('Entonces, ¿vendrán a las cinco?',/no sé|sin hora/i)
  await salir()
  await iniciar('P2-ESC-3-01')
  await decir('¿Cómo se siente ahora?',/hablar|sola|tiempo|tardes|anochecer|charlar/)
  await salir()
  await iniciar('P2-ESC-1-06')
  await decir('¿Puede hablar despacio?',/aire|respir/i)
  await salir()
  assert.deepEqual(errores,[])
  assert.deepEqual(red,[])
  console.log('Seis estilos, acuerdos, rectificación, recuperación, baño, aniversario y dificultad respiratoria sin red OK')
 }finally{await browser.close()}
}
comprobar().catch(e=>{console.error(e);process.exitCode=1})
