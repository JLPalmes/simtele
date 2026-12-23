'use strict'
// La vista formativa consume el mismo balance que el historial. No suma puntos.
const consejos={
 'Comunicación':'Antes de cerrar, comprueba con la persona qué ha entendido y quién seguirá al cargo.',
 'Protocolos':'Concreta el motivo de la llamada con una pregunta abierta y comprueba la respuesta.',
 'Decisiones':'Contrasta el relato con la prioridad y la actuación que has registrado.',
 'Documentación':'Completa el informe con los hechos comprobados, las gestiones y lo que queda pendiente.',
 'Continuidad asistencial':'Indica qué queda pendiente, quién lo asumirá y cuándo se comprobará.'
}
function practicar(p){
 const texto=p.datos.join(' ')
 if(p.critico)return 'Distingue pedir ayuda de obtener confirmación. Revisa qué recurso corresponde según el protocolo y comprueba su respuesta.'
 if(/Presión|Petición de pausa|Ritmo de la conversación/.test(texto))return 'Deja tiempo para responder. Prueba a decir «Tómese su tiempo, le escucho».'
 if(/Forma de preguntar/.test(texto))return 'Haz una sola pregunta cada vez y espera la respuesta antes de pasar a la siguiente.'
 if(/Seguridad sin confirmar/.test(texto))return 'Explica solo lo confirmado. Evita prometer plazos o resultados que desconoces.'
 if(/Compromiso ·/.test(texto))return 'Comprueba que cada aviso prometido tenga una gestión vinculada o una rectificación explícita.'
 if(/ · Acceso · /.test(texto))return 'Comprueba quién puede abrir la puerta y distingue la llegada al portal de la entrada en la vivienda.'
 if(/ · Seguimiento · |Agenda vencida/.test(texto))return 'Revisa si procede programar un seguimiento y deja constancia de la decisión.'
 if(/Sin clasificar/.test(texto))return 'Registra la categoría y la prioridad. Justifica ambas con lo que has averiguado.'
 if(/Comunicación en curso/.test(texto))return 'Revisa qué llamadas siguen abiertas y decide cómo asegurar la continuidad antes de terminar el turno.'
 return consejos[p.area]
}
function preparar(grupos){
 const aciertos=[],riesgos=[],revisar=[],correcciones=[],sugerencias=new Map()
 for(const g of grupos){
   const id=g.titulo.split(' · ')[0]
   const {observaciones,objetivos,criterios,citas}=g.formacion
   for(const n of observaciones){
     if(n.tipo==='Acertado')aciertos.push([id,n.tema,n.cod+' · Turno '+n.turno+' · «'+n.texto+'»'])
   }
   for(const texto of objetivos)aciertos.push([id,'Objetivo de la agenda',texto])
   for(const c of criterios){
     if(c.state==='Acreditado')aciertos.push([id,c.area,c.description])
   }
   for(const texto of g.balance.correcciones)correcciones.push([id,'Rectificación registrada',texto])
   for(const p of g.balance.puntos){
     const pruebas=[...p.datos]
     if(p.critico)pruebas.push(...citas)
     for(const n of observaciones){
       if(n.tipo==='Revisar'&&!n.revision&&p.datos.includes(n.cod+' · '+n.tema+' · intervención '+n.turno))
         pruebas.push('Dijiste «'+n.texto+'». '+n.pauta)
     }
     const entrada=[id,p.area,...pruebas]
     const destino=p.critico?riesgos:revisar
     destino.push(entrada)
     const consejo=practicar(p)
     if(!sugerencias.has(consejo))sugerencias.set(consejo,{id,consejo,critico:p.critico})
   }
 }
 const siguientes=[...sugerencias.values()].sort((a,b)=>Number(b.critico)-Number(a.critico)).slice(0,3)
 return {aciertos,riesgos,revisar,correcciones,siguientes}
}
function html(grupos,esc){
 const {aciertos,riesgos,revisar,correcciones,siguientes}=preparar(grupos)
 function bloque(titulo,items,vacio){
   return '<div><h4>'+titulo+'</h4>'+(items.length?'<ul>'+items.map(([id,tema,...datos])=>
     '<li style="margin-bottom:8px"><strong>'+esc(id)+' · '+esc(tema)+'</strong><br>'+datos.map(esc).join('<br>')+'</li>').join('')+'</ul>':'<p>'+vacio+'</p>')+'</div>'
 }
 return '<div class="formativa" style="line-height:1.45;overflow-wrap:anywhere"><p>Revisa las evidencias de tu actuación. No se asigna una nota.</p>'+
   bloque('Riesgos críticos',riesgos,'No se han detectado riesgos críticos en las evidencias disponibles.')+
   bloque('Aciertos',aciertos,'No hay suficientes evidencias para destacar un acierto. Revisa el diálogo y las actuaciones.')+
   bloque('Aspectos que debes revisar',revisar,'Sin otros aspectos señalados.')+
   (correcciones.length?bloque('Rectificaciones',correcciones,''):'')+
   '<h4>Para tu próximo intento</h4>'+(siguientes.length?'<ol>'+siguientes.map(x=>'<li>'+esc(x.consejo)+' <small>('+esc(x.id)+')</small></li>').join('')+'</ol>':
   '<p>Repite el caso y compara qué información has obtenido y qué decisiones has tomado.</p>')+'</div>'
}
// Una evidencia por intento. Las incidencias prevalecen sobre los aciertos.
function competencias(grupos,s){
 const datos={}
 function registrar(area,valor='Acierto'){
  if(!datos[area]||valor==='Revisar'||valor==='Rectificado'&&datos[area]==='Acierto')datos[area]=valor
 }
 for(const {formacion:f,balance} of grupos){
  for(const n of f.observaciones){
   if(n.tipo==='Acertado')registrar(n.tema==='Presentación'?'Presentación':'Escucha activa')
   if(n.tipo==='Revisar'&&/Presión|pausa|Ritmo|Forma de preguntar/.test(n.tema))registrar('Escucha activa',n.revision?'Rectificado':'Revisar')
  }
  if(f.objetivos.length)registrar('Objetivo de agenda')
  for(const c of f.criterios){
   if(c.area==='Exploración'&&c.state==='Registrado')registrar('Recogida de información')
   if(c.area==='Valoración'&&['Registrado','Revisar'].includes(c.state))registrar('Valoración de alarmas',c.state==='Registrado'?'Acierto':'Revisar')
   if(c.area==='Movilización'&&c.state==='Acreditado')registrar('Movilización de recursos')
  }
  if(balance.puntos.some(p=>p.critico)){
   registrar('Movilización de recursos','Revisar')
   registrar('Cierre','Revisar')
  }
 }
 for(const a of s.calls.filter(x=>!x.automatic&&x.spoken)){
  if(a.end==null)registrar('Cierre','Revisar')
  else if(a.outcome!=='Corte'&&a.report?.resultado==='Comunicación realizada'){
   const despedida=a.chat.some(([actor,t])=>actor==='Puesto 04'&&/hasta (luego|pronto)|adiós|buen día|me despido/i.test(t))
   if(despedida)registrar('Cierre','Acierto')
  }
  if(a.end!=null)registrar('Registro de actuaciones',a.report?.summary?.trim()?'Acierto':'Revisar')
 }
 return datos
}
module.exports={preparar,html,competencias}
