'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {evaluar}=require('../puesto/intervenciones.cjs')
const {preparar,html}=require('../libre/formacion.cjs')
const voz=t=>['Carmen',t]
const op=t=>['Puesto 04',t]
const turno=(chat,jobs=[])=>({finished:true,calls:[{id:0,code:'E-01',p:0,person:'Carmen',incoming:true,chat}],jobs})
const valorar=(...chat)=>preparar(evaluar(turno(chat)))
test('Una hipótesis o una negación no bastan para atribuir un riesgo a la persona',()=>{
 for(const t of ['¿Y si no consigo levantarme?','No me duele nada.','Me preocupa no poder levantarme.','No tengo dolor en el pecho.']){
   assert.equal(valorar(voz('Estoy en el suelo.'),voz(t)).riesgos.length,0,t)
 }
 assert.equal(valorar(voz('Estoy en el suelo.'),op('¿Le duele la cadera?')).riesgos.length,0)
})
test('Las citas proceden de síntomas comunicados y se mantienen al cambiar de personalidad',()=>{
 const chat=[voz('Estoy en el suelo.'),voz('¿Y si no consigo levantarme?'),voz('Me duele la cadera.')]
 const f=valorar(...chat)
 assert.equal(f.riesgos.length,1)
 assert.match(f.riesgos[0].join(' '),/Estoy en el suelo.*Me duele la cadera/)
 assert.doesNotMatch(f.riesgos[0].join(' '),/Y si/)
 assert.match(f.siguientes[0].consejo,/confirmación/)
})
test('El aviso, la aceptación y la entrada dan lugar a evidencias diferentes',()=>{
 const chat=[voz('Me he caído. No puedo levantarme.'),op('Voy a avisar al 112.')]
 const recurso={kind:'112',call:0,p:0,state:'Solicitado'}
 const ver=()=>preparar(evaluar(turno(chat,[recurso])))
 assert.equal(ver().riesgos.length,1)
 recurso.confirmed=40
 recurso.state='En camino'
 assert.equal(ver().riesgos.length,0)
 assert.ok(ver().aciertos.some(a=>a.includes('Movilización')))
 assert.ok(ver().revisar.some(a=>a.join(' ').includes('Acceso')))
 recurso.state='En vivienda'
 assert.ok(ver().aciertos.some(a=>a.includes('Acceso')))
})
test('La presentación admite ambos órdenes y la escucha distingue negaciones',()=>{
 for(const texto of ['Soy Ana de teleasistencia.','Le habla Ana de la central.','Teleasistencia, mi nombre es Ana.']){
   assert.ok(valorar(op(texto)).aciertos.some(a=>a.includes('Presentación')))
 }
 for(const texto of ['No soy Ana de teleasistencia.','Le escucho mal.','No me quedo en línea con usted.','No le estoy escuchando.','No puedo esperar.']){
   assert.equal(valorar(op(texto)).aciertos.length,0,texto)
 }
 assert.ok(valorar(op('No le oigo bien. Tómese su tiempo.')).aciertos.length)
})
test('Las correcciones se distinguen de los errores y la disculpa sola no verifica un plazo',()=>{
 const f=valorar(op('Espabile.'),op('Disculpe, tómese su tiempo.'))
 assert.equal(f.correcciones.length,1)
 assert.ok(!f.revisar.some(a=>a.join(' ').includes('Espabile')))
 const g=valorar(op('En cinco minutos llegan.'),op('Perdone.'))
 assert.ok(g.revisar.some(a=>a.join(' ').includes('En cinco minutos llegan')))
})
test('El resumen escapa citas, limita consejos y conserva el registro original',()=>{
 const s=turno([op('Soy Ana de teleasistencia. <img src=x>'),voz('Estoy en el suelo. Me duele la pierna.'),op('Espabile.'),op('No es nada.')])
 const antes=JSON.stringify(s)
 const grupos=evaluar(s)
 const salida=html(grupos,t=>String(t).replaceAll('<','&lt;'))
 assert.ok(!salida.includes('<img'))
 assert.ok(salida.includes('&lt;img'))
 assert.equal(preparar(grupos).siguientes.length,3)
 assert.equal(JSON.stringify(s),antes)
})

test('La dificultad para respirar y su negación no reciben la misma alerta',()=>{
 assert.equal(valorar(voz('Me cuesta… respirar.')).riesgos.length,1)
 assert.equal(valorar(voz('No me cuesta respirar.')).riesgos.length,0)
})
test('El objetivo acreditado de una agenda se distingue de una gestión pendiente',()=>{
 const s=turno([])
 const a=s.calls[0]
 Object.assign(a,{incoming:false,task:0,goal:'Confirmar cita',semantic:{estado:'Cumplido',motivo:'Fecha y hora comprobadas'}})
 assert.ok(preparar(evaluar(s)).aciertos.some(x=>x.join(' ').includes('Fecha y hora comprobadas')))
 a.semantic.estado='Revisar'
 assert.equal(preparar(evaluar(s)).aciertos.length,0)
})

const {competencias}=require('../libre/formacion.cjs')
const evidencias=s=>competencias(evaluar(s),s)
test('Sin actuaciones observables no se atribuye dominio de competencias',()=>{
 assert.deepEqual(evidencias(turno([])),{})
 const s=turno([op('Soy Ana de teleasistencia.')])
 assert.equal(evidencias(s)['Presentación'],'Acierto')
 assert.equal(evidencias(s)['Escucha activa'],undefined)
})
test('Rectificar conserva la evidencia y la reflexión personal no altera el balance',()=>{
 const s=turno([op('Espabile.'),op('Disculpe, tómese su tiempo.')])
 const resultado=evidencias(s)
 assert.equal(resultado['Escucha activa'],'Rectificado')
 s.reflexiones=['Le escucho.','Me duele la cadera.','Voy a avisar al 112.','']
 assert.deepEqual(evidencias(s),resultado)
})
test('Una despedida con riesgo sin atender sigue requiriendo revisión',()=>{
 const s=turno([voz('Me he caído. No puedo levantarme.'),op('Hasta luego.')])
 Object.assign(s.calls[0],{spoken:true,end:10,report:{resultado:'Comunicación realizada',summary:'Caída.'}})
 const datos=evidencias(s)
 assert.equal(datos.Cierre,'Revisar')
 assert.equal(datos['Registro de actuaciones'],'Acierto')
 assert.equal(datos['Movilización de recursos'],'Revisar')
})
