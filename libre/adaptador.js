// El puesto solo conoce el intento actual. La ventana principal administra los perfiles.
const submitting=false,conflict=false
let pendiente=false,ultimo=''
function save(){
 if(pendiente)return
 pendiente=true
 queueMicrotask(()=>{pendiente=false;enviar('guardar')})
}
function enviar(tipo){
 if(writing)return
 const state=serializeClassroomState()
 if(tipo==='guardar'&&state===ultimo)return
 ultimo=state
 let resultado
 if(tipo==='archivar'){
  const grupos=local['./intervenciones.cjs'].evaluar(s)
  const riesgos=local['./global.cjs'].globalTurno(grupos,true).criticos.length
  resultado={evidencias:local['./formacion.cjs'].competencias(grupos,s),criterio:16,riesgos,otros:grupos.reduce((n,g)=>n+g.balance.puntos.length,0)-riesgos,intervenciones:grupos.length}
 }
 parent.postMessage({tipo,state,resultado,token:aula.token},'*')
}
addEventListener('message',e=>{
 if(e.source!==parent||e.data?.token!==aula.token)return
 if(e.data.tipo==='estado')$('#saved').textContent=e.data.texto
 if(e.data.tipo==='salir'&&dlg.open&&dlg.querySelector('form')){
  parent.postMessage({tipo:'pendiente',token:aula.token},'*');return
 }
 if(e.data.tipo==='confirmado')enviar('salir')
 if(e.data.tipo==='salir'||e.data.tipo==='copia')enviar(e.data.tipo)
})
setInterval(()=>{if(!s.finished&&!document.hidden)save()},5000)
const preguntas=['¿Qué he hecho bien?','¿Qué información me ha faltado obtener?','¿Qué habría hecho de otra manera?','¿Qué quiero mejorar en mi próxima intervención?']
function reflexion(lectura){
 return '<div class="reflexion">'+preguntas.map((q,i)=>{
  const texto=esc(s.reflexiones?.[i]||'')
  return lectura?(texto?'<p style="white-space:pre-wrap;overflow-wrap:anywhere"><b>'+q+'</b><br>'+texto+'</p>':''):
   '<label>'+q+'<textarea rows="2" maxlength="1200" oninput="s.reflexiones['+i+']=this.value;save()">'+texto+'</textarea></label>'
 }).join('')+'</div>'
}
function deliver(){
 if(aula.archivado)return analizar()
 s.reflexiones??=preguntas.map(()=>'')
 pop('Antes del análisis',box('Reflexión opcional. Se guarda con tu intento y no influye en el análisis. Puedes dejar las respuestas en blanco.')+reflexion(false)+B('Ver análisis','analizar()','go'))
}
function analizar(){
 const grupos=local['./intervenciones.cjs'].evaluar(s)
 const formativa=local['./formacion.cjs'].html(grupos,esc)
 const aviso=aula.anterior?box('Intento anterior a PL-16. Esta revisión aplica los criterios actuales. El historial conserva el resultado original.'):''
 const informe=local['./intervenciones.cjs'].html(s,esc,grupos)
   .replace('El docente decide la valoración con la rúbrica.','Usa las evidencias para revisar tus decisiones. No se asigna una nota.')
   .replace('Las observaciones orientan la revisión docente.','Compara tus actuaciones con el diálogo.')
 pop('Mi autoevaluación',aviso+reflexion(true)+formativa+'<details><summary>Ver evaluación completa por áreas e intervenciones</summary>'+informe+'</details>'+L(B('Seguir revisando','dlg.close()')+(aula.archivado?'':B('Guardar en historial','archivar()','go'))))
 dlg.style.width='min(850px,90vw)'
 dlg.addEventListener('close',()=>dlg.style.removeProperty('width'),{once:true})
}
function archivar(){
 if(!s.finished)return
 enviar('archivar')
}

addEventListener('error',()=>parent.postMessage({tipo:'error',token:aula.token},'*'))
if(aula.archivado)addEventListener('load',()=>{
 document.querySelectorAll('nav button').forEach(b=>b.remove())
 $('nav').textContent='Historial · Resultado de solo lectura'
 deliver()
})
