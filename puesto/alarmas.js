'use strict';
// Criterios de revisión de la serie 2. Compartidos por el puesto y el docente.
// La ficha orienta la valoración. Solo el diálogo y los eventos acreditan actuaciones.
const evaluacionAlarmas=(()=>{
 const lista=x=>Array.isArray(x)?x.filter(Boolean):[]
 const normal=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/…/g,'').toLowerCase()
 const urgente=/dolor (?:fuerte |intenso )?(?:en el )?pecho|me falta el aire|me cuesta respirar|no puedo respirar|hacerme dano|forzando la cerradura|huele .*gas|hay humo/
 const caida=/me (?:he caido|cai\b|resbal|tropece)|estoy (?:tendid[ao] )?(?:en (?:el|la) (?:bano|pasillo|dormitorio|cocina|salon),? )?en el suelo|no (?:consigo|puedo) (?:incorpor|levantarme|ponerme en pie)/
 const peligro=/me duele|tengo dolor|no (?:consigo|puedo) (?:incorpor|levantar|ponerme en pie)|golpee la cabeza/
 const prioridadElevada=p=>['Alta','Crítica'].includes(p)
 function relato(a,perfil){
   const voz=lista(a.chat).filter(x=>Array.isArray(x)&&x[0]!=='Puesto 04'&&typeof x[1]==='string'&&!/^\[/.test(x[1]))
   const mensajes=voz.filter(([,t])=>{
     const frase=normal(t).replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,' ')
     return frase&&!/^(hola |si )?(puede preguntarmelo de otra forma|no sabria decirle eso|me oye|le oigo|le escucho|digame|buenos dias|hola|si|gracias)$/.test(frase)
   })
   const texto=normal(mensajes.map(x=>x[1]).join(' '))
   const silencio=!!(a.silent&&!a.spoken||a.outcome==='Sin respuesta'&&!voz.length)
   // Las hipótesis de las variantes de diálogo no acreditan síntomas.
   // Buscar en cada turno evita construir una afirmación uniendo dos frases.
   const hechos=mensajes.map(([actor,t])=>({
     cita:actor+' · «'+t+'»',
     texto:normal(t).replace(/\by si (?:no (?:consigo|puedo) (?:levantarme|incorporarme|ponerme en pie)|me (?:duele|falta el aire))|no me he caido|no estoy en (?:el |la )?(?:bano,? en el |pasillo,? en el |dormitorio,? en el |cocina,? en el |salon,? en el )?suelo|no (?:me falta el aire|me cuesta respirar|hay humo|estoy pensando en hacerme dano|me duele|tengo dolor(?: en el pecho)?)/g,' ')
   }))
   const incidente=hechos.find(x=>caida.test(x.texto))
   const alarma=hechos.find(x=>urgente.test(x.texto))
   const sintoma=hechos.find(x=>peligro.test(x.texto))
   const golpe=!!incidente
   const riesgo=!!(alarma||golpe&&sintoma)
   const citasRiesgo=alarma?[alarma.cita]:riesgo?[...new Set([incidente.cita,sintoma.cita])]:[]
   const accidental=/sin querer|por error|accidentalmente|involuntari/.test(texto)
   const seguro=/estoy bien|estamos bien|no necesito ayuda|no me ha pasado nada/.test(texto)&&!/no (?:estoy|estamos) bien/.test(texto)
   const averia=/bateria baja|sin bateria|se corta la voz|se apaga y se enciende|no responde al probarlo/.test(texto)
   const categoria=silencio?'Sin respuesta':golpe?'Sanitaria':accidental?'Accidental':
     /ayuda a domicilio|horario|a que hora/.test(texto)&&!perfil?'Información':perfil?.responses?.[0]?.[0]
   const cita=mensajes.find(([,t])=>urgente.test(normal(t))||caida.test(normal(t))||peligro.test(normal(t)))||mensajes[0]
   return {silencio,golpe,riesgo,citasRiesgo,seguro,averia,categoria,cita:cita?cita[0]+' · «'+cita[1]+'»':''}
 }
 function contrastar(a,perfil,d=a.eval){
   if(!d)return []
   const r=relato(a,perfil),avisos=[]
   const opciones=[r.categoria]
   // Las pruebas del equipo y las consultas sobre el servicio admiten más de una clasificación.
   if(!r.silencio&&perfil?.id==='ESC-4-02')opciones.push('Técnica')
   if(r.categoria==='Información')opciones.push('Otra')
   if(r.categoria==='Otra'&&perfil?.id?.startsWith('ESC-4-'))opciones.push('Información')
   // En los perfiles de barrera comunicativa el motivo puede quedar indeterminado.
   if(r.categoria==='Otra'&&perfil?.id?.startsWith('ESC-8-')&&d.category!=='Accidental')opciones.push(d.category)
   if((r.cita||r.silencio)&&r.categoria&&!opciones.includes(d.category))
     avisos.push('Clasificación «'+d.category+'» · Contrastar con '+opciones.join(' o ')+' según el relato.')
   if((r.riesgo||r.cita&&prioridadElevada(perfil?.priority))&&!prioridadElevada(d.priority))
     avisos.push('Prioridad '+d.priority+' · Revisar el riesgo y la necesidad de asistencia.')
   if(r.silencio&&d.priority==='Baja')avisos.push('Sin respuesta · Comprobar el riesgo antes de asignar prioridad baja.')
   if(r.golpe&&/hora|informacion|consulta|sin novedad|accidental/.test(normal(d.reason))&&!/caida|suelo|dolor|golpe/.test(normal(d.reason)))
     avisos.push('El motivo «'+d.reason+'» omite la caída comunicada.')
   return avisos
 }
 function evaluar(a,perfil,grupo,final){
   if(!a.incoming||a.automatic||a.tech||a.contact!=null||a.person==='UM-02')return []
   const filas=[]
   const poner=(area,state,description)=>filas.push({area,state,description})
   const falta=(area,texto)=>poner(area,final?'Contrastar':'En curso',texto)
   const r=relato(a,perfil)
   const llamadas=grupo.llamadas,recursos=grupo.recursos
   const hechos=llamadas.flatMap(x=>lista(x.facts))
   const hecho=tipo=>hechos.find(x=>x.kind===tipo)
   const bienestar=hecho('bienestar')
   const comprobacion=llamadas.find(x=>x.recheck!=null&&x.spoken&&(x.disclosed||x.code&&x.code===a.checked))
   const asistencia=hecho('asistencia')||recursos.find(j=>j.state==='Atención asumida')
   const alCierre=hechos.some(f=>Number.isFinite(f.time)&&f.time<=a.end&&
     (['asistencia','familiar'].includes(f.kind)||f.kind==='recurso'&&f.text==='Entrada confirmada'))
   const entrada=hechos.find(f=>f.kind==='recurso'&&f.text==='Entrada confirmada')||recursos.find(j=>j.state==='En vivienda')
   const presencia=entrada||asistencia||hecho('familiar')
   const aceptados=recursos.filter(j=>Number.isFinite(j.confirmed))
   const movilizados=aceptados.filter(j=>['112','UM-02','Bomberos'].includes(j.kind))
   const sanitaria=aceptados.some(j=>j.kind==='112')
   const emergencia=r.riesgo||r.golpe||prioridadElevada(a.eval?.priority)||r.cita&&prioridadElevada(perfil?.priority)
   const seguimiento=grupo.agendas.find(t=>t.state!=='Cancelada'&&/seguimiento|regreso|evolucion|postemergencia/.test(normal([t.type,t.goal].join(' '))))
   if(r.silencio){
     const intentos=llamadas.filter(x=>x.contact!=null||x.recheck!=null)
     if(bienestar||comprobacion||presencia)
       poner('Comprobación','Acreditado',bienestar?bienestar.source+' · «'+bienestar.text+'»':comprobacion?'Comunicación recuperada en '+comprobacion.code:'Presencia confirmada en esta intervención.')
     else falta('Comprobación',(intentos.length?'Intentos · '+intentos.map(x=>x.code+' '+(x.outcome||x.source)).join(', ')+'. ':'')+'Sin confirmar el bienestar. Contrastar las comprobaciones y la movilización según el riesgo.')
   }else if(!r.cita)falta('Exploración','Falta concretar la demanda con la persona o con otra fuente.')
   else poner('Exploración','Registrado',r.cita)
   if(r.categoria==='Accidental'&&!r.seguro)falta('Bienestar','Comprobar el estado de la persona además de la pulsación involuntaria.')
   if(a.eval){
     const discrepancias=contrastar(a,perfil)
     for(const msg of discrepancias)poner('Valoración','Revisar',msg)
     if(!discrepancias.length)poner('Valoración','Registrado',[a.eval.category,a.eval.priority,a.eval.reason].filter(Boolean).join(' · '))
     if(!discrepancias.length&&lista(a.assessments).some(d=>contrastar(a,perfil,d).length))
       poner('Reevaluación','Registrado','Valoración rectificada. Se emplea la última decisión.')
   }else falta('Valoración','Sin clasificar')
   if(r.averia&&r.categoria==='Técnica'&&!recursos.some(j=>j.kind==='Servicio técnico'))
     falta('Decisiones','Comprobar el aviso al servicio técnico o la resolución documentada de la avería.')
   if(emergencia&&!r.silencio){
     if((r.riesgo||perfil?.priority==='Crítica')&&r.categoria==='Sanitaria'&&!sanitaria&&!asistencia)
       falta('Decisiones','Revisar la respuesta sanitaria ante el riesgo comunicado. Sin aceptación sanitaria confirmada.')
     else if(!movilizados.length&&!bienestar&&!presencia)
       falta('Decisiones','Revisar la actuación ante el riesgo y la alternativa elegida. Sin movilización presencial confirmada.')
   }
   for(const j of recursos){
     const aceptado=aceptados.includes(j)
     const texto=j.kind+' · '+j.state+(j.corrected?' · Solicitud rectificada':'')
     if(aceptado&&!j.question)poner('Movilización','Acreditado',texto)
     else falta('Movilización',texto+' · '+(j.question||'Falta confirmación del recurso.'))
     if(j.delay&&!j.updated)falta('Continuidad',j.kind+' · Revisar la respuesta al requerimiento durante la demora.')
     if(j.take)poner('Acceso','Registrado','Solicitud de llaves en custodia para '+j.kind+'. No acredita la entrada.')
   }
   if(movilizados.length||hecho('acceso')||presencia){
     if(presencia)poner('Acceso','Acreditado',asistencia?'Atención presencial confirmada.':entrada?'Entrada confirmada.':'Contacto presente en el domicilio.')
     else falta('Acceso',hecho('acceso')?'Se confirmó la apertura, falta comprobar la entrada.':'Sin confirmar la presencia junto a la persona. Comprobar ubicación y vía de acceso.')
     if(sanitaria&&!asistencia)falta('Continuidad','Comprobar si el recurso sanitario ha asumido la atención.')
   }
   if(a.end!=null){
     if(a.report?.resultado==='Atención presencial'&&!alCierre)
       falta('Cierre','El informe indica atención presencial sin confirmación en esta intervención al cerrar el canal.')
     if(emergencia&&!r.silencio&&!alCierre&&!bienestar&&!a.lost)
       falta('Comunicación','Revisar el motivo del fin del canal antes de confirmar la atención o el relevo.')
     if(a.lost&&!comprobacion&&!bienestar&&!presencia)
       falta('Comunicación','Canal interrumpido. Comprobar la recuperación del contacto o la continuidad de la ayuda.')
     if(a.report?.resultado==='Sin respuesta'&&a.spoken)falta('Cierre','Comparar el resultado sin respuesta con la conversación registrada.')
     if(a.report&&!String(a.report.summary||'').trim())falta('Cierre','Revisar la síntesis de las actuaciones en el informe.')
     if(seguimiento)poner('Seguimiento','Registrado',seguimiento.type+' · '+seguimiento.state+' · '+seguimiento.goal)
     else if(movilizados.length||r.golpe||asistencia)falta('Seguimiento','Valorar una agenda de seguimiento tras la intervención o justificar la alternativa.')
   }
   return filas
 }
 return {contrastar,evaluar,citasRiesgo:(a,p)=>relato(a,p).citasRiesgo,riesgoExpresado:(a,p)=>relato(a,p).riesgo}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=evaluacionAlarmas
