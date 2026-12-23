// Cada comunicación guarda sus propios acuerdos en el borrador del alumno.
// Ninguna afirmación del operador cambia la ficha ni el estado de los recursos.
const memoriaDialogo=(()=>{
 const aperturas={
   'ESC-8-05':['Vecina','Soy la vecina. Le he ayudado a avisar. Le paso con la titular.'],
   'ESC-8-08':['Conviviente','Vivo con la titular. Se pone ella. Repítale las preguntas si lo necesita.']
 }
 function abrir(a,perfil){
   const inicio=aperturas[perfil.id]
   if(inicio)a.chat.push([...inicio])
   a.chat.push([inicio?a.person:'Canal',perfil.greeting])
 }
 function historial(a){
   return a.chat.filter(([who])=>who==='Puesto 04'||who===a.person||who==='Canal').map(([who,t])=>[who==='Puesto 04',t])
 }
 // Los acuerdos proceden del diálogo, nunca acreditan el movimiento de un recurso.
 function resumen(x,paraModelo=false){
   const sujeto=paraModelo?'El operador':'Usted'
   const dijo=paraModelo?'El operador me dijo':'Me dijo'
   if(x.estado==='rechazada')return 'Le dije que por ahora no hacía falta.'
   if(x.estado==='condicional')return sujeto+' se encargaría de '+x.gestion+' si fuese necesario.'
   if(x.estado==='pendiente')return dijo+' que sigue pendiente '+x.gestion+'.'
   if(x.estado==='intento sin respuesta')return dijo+' que intentó '+x.gestion+' pero no obtuvo respuesta.'
   if(x.estado==='oferta aceptada')return (paraModelo?'Acepté la propuesta del operador de ':'Acepté su propuesta de ')+x.gestion+'. Aún no me ha confirmado que lo haya hecho.'
   if(x.estado==='realizada según el operador'){
     if(x.recepcion)return dijo+' que '+x.destinatario+' ya recibió el aviso.'
     return dijo+' que ya se había ocupado de '+x.gestion+'.'
   }
   if(x.gestion==='devolver la llamada')return sujeto+' quedó en volver a llamarme'+(x.hora?' a las '+x.hora:'. No recuerdo una hora concreta')+'.'
   return 'Quedamos en que '+sujeto.toLowerCase()+' iba a '+x.gestion+'. No me ha confirmado que lo haya hecho.'
 }
 function contexto(a){
   const items=Object.values(a.acuerdos||{})
   if(!items.length)return ''
   const notas=items.map(x=>resumen(x,true))
   return ' Recuerdos de esta llamada. '+notas.join(' ')+' No deduzcas un desplazamiento o una llegada a partir de un aviso.'
 }
 const destinos=[
   [/ambulancia|112|emergencias|sanitari/,'ayuda sanitaria'],
   [/unidad movil/,'unidad móvil'],
   [/tecnico|averia/,'servicio técnico'],
   [/hija|elena/,'hija'],
   [/contacto|familiar|familia/,'contacto']
 ]
 const devolucion='devolver la llamada'
 // Una corrección sin nombre solo identifica el aviso si hay un único candidato.
 function intentoFallido(a,q,destino){
   const claves=Object.keys(a.acuerdos||{}).filter(k=>a.acuerdos[k].gestion.startsWith('avisar'))
   const corrige=/rectific|corrijo|equivoque|error|en realidad/.test(q)
   if(!destino&&(!corrige||claves.length!==1))return '¿A quién intentó llamar?'
   const clave=destino||claves[0]
   const previo=a.acuerdos?.[clave]
   if(!previo)return
   if(previo.recepcion&&!corrige&&/otra vez|de nuevo|volvi a|segunda vez/.test(q))
     return 'Entiendo, esta vez no han contestado.'
   a.acuerdos[clave]={...previo,estado:'intento sin respuesta',recepcion:false,turno:a.chat.length}
   a.ultimoAcuerdo=clave
   return 'Entiendo, no ha conseguido hablar con nadie.'
 }
 function consulta(memoria,q){
   const claves=destinos.filter(([test])=>test.test(q)).map(([,k])=>k)
   const generica=/(?:eso|esto|lo anterior|lo que hablamos).*(?:hecho|resuelto|gestionado|pendiente)|(?:lo ha|lo he|se ha) (?:ya )?(?:hecho|resuelto|gestionado)/.test(q)
   if(!claves.length&&generica&&Object.keys(memoria).length>1)
     return '¿A qué gestión se refiere? Hemos hablado de varias.'
   const hora=/a que hora|cuando|horario|la hora/.test(q)
   if(!claves.length&&memoria[devolucion]&&hora&&/llam|telefone/.test(q)&&!/cita|visita/.test(q))
     return resumen(memoria[devolucion])
   const promesa=/prometi|me comprometi|quede en|le dije que haria/.test(q)
   if(claves.length===1&&promesa&&!memoria[claves[0]]&&/avis|llam|contactar/.test(q))
     return 'No recuerdo que me haya prometido eso.'
   const resultado=/le consta|falta (?:decir|avisar)|se ha enterado|logr(?:o|e|aron).*hablar|consiguio.*hablar|llegue a hablar|intento|pude hablar|se pudo hablar|respondio.*propuesta/.test(q)
   if(!resultado&&!promesa&&!generica&&!/recuerd|acordamos|quedamos|quedo hecho|que falta|pendiente|se completo|recibio|recibieron|confirmo la recepcion|resultado del aviso|que gestiones/.test(q))return
   if(!claves.length&&generica)claves.push(...Object.keys(memoria))

   if(/proxima (?:conversacion|llamada)|devol(?:ver|ucion)|volver.*llamar|llamara de nuevo/.test(q))claves.push(devolucion)
   if(/\bcita\b/.test(q))claves.push('comprobar la cita')
   if(!claves.length&&/que falta por (?:hacer|gestionar)|que gestiones|quedamos|acordamos|quedo hecho/.test(q))claves.push(...Object.keys(memoria))
   if(!claves.length||claves.some(k=>!memoria[k]))return
   if(claves.length===1&&!resultado&&!promesa&&!generica&&!/aviso|avisar|llam|recib|propuesta|gestion|pendiente|aclaracion|acordamos|quedamos|proxima conversacion|complet|rectific/.test(q))return
   return claves.map(k=>{
     const x=memoria[k]
     let frase=resumen(x)
     if(x.destinatario&&!x.recepcion&&x.estado==='realizada según el operador'&&/recib|recepcion/.test(q))frase+=' No sé si recibió el aviso.'
     if(k==='ayuda sanitaria'&&/ambulancia|desplazamiento/.test(q))frase+=' No sé si viene una ambulancia.'
     return frase
   }).join(' ')
 }
 function acuerdo(a,q,id){
   // Separar actuaciones solo cuando la segunda cláusula tiene verbo propio.
   if(!/[¿?]/.test(q)){
     const partes=q.split(/(?:[.;]\s+|,?\s+(?:y|pero)\s+)(?=(?:ya |todavia |aun )?(?:no )?(?:he |hemos |voy a |vamos a |volvere a |avisare |llamare |rectifico))/)
     if(partes.length>1){
       let respuesta
       for(const parte of partes)respuesta=acuerdo(a,parte,id)||respuesta
       return respuesta
     }
   }
   const memoria=a.acuerdos||{}
   q=q.replace(/(?:yo )?me (?:ocup[oé]|hare cargo) de /g,'me encargo de ')
      .replace(/si (?:fuese|fuera|es) (?:preciso|necesario)/g,'si hace falta')
      .replace(/(?:lo )?haria yo/g,'me encargo yo')
      .replace(/no (?:he|hemos) hecho (?:ninguna )?llamada/g,'no he llamado a nadie')
      .replace(/a quien (?:iba|voy) (?:yo )?a (?:llamar|avisar)/g,'en que quedamos')

   const cita=id==='ESC-6-02'&&/comprob|consult|verific|confirmar|revisar/.test(q)
   const retorno=/le llamare (?:luego|despues|mas tarde|a las?)|volver a llamar|llamarle (?:luego|despues|mas tarde)|volvere a llamar|devolverle la llamada/.test(q)
   const destino=destinos.find(([test])=>test.test(q))?.[1]
   const avisoFuturo=/\b(?:dare|daremos|pasare|pasaremos|cursare|cursaremos) (?:el |un )?aviso\b/.test(q)
   const recibido=/(?:ha llegado|llego|ha recibido|recibio) (?:el |mi )?(?:aviso|mensaje)|confirmad[oa] (?:la recepcion|el aviso)/.test(q)&&
     !/\b(?:no|sin|pendiente de|no se si)\b.{0,30}(?:lleg|recib|confirm)/.test(q)
   const hablado=destino&&!/no (?:he |hemos )?habl/.test(q)&&/(?:acabo de hablar|he hablado|hemos hablado|hable) con\b/.test(q)&&recibido
   const accion=hablado||/avis|llam|contact|moviliz|enviar|enviado|encarg|gestion|comunicar/.test(q)
   const pregunta=/^[¿?]|^(?:me|le) (?:ha|han) |^(?:quien|cuando|como|ya ha|ya se ha|ha |han )/.test(q)
   // No transformar una duda del operador en un hecho ni en una rectificación.
   if(/\b(?:no se si|no recuerdo si|quizas|puede que|creo que|no estoy segur[oa] de si)\b/.test(q))return
   const interrogativa=pregunta||/[¿?]|^(?:recuerda|sabe si|me puede decir|le dije que|se acuerda)/.test(q)
   // La falta de confirmación de salida no deshace el aviso al 112.
   if(!interrogativa&&destino==='ayuda sanitaria'&&memoria[destino]&&
      /no (?:me |nos )?(?:han? |han? podido )?confirmado (?:que |si |el )?(?:venga|viene|vaya a venir|salga|haya salido|desplazamiento|envio)/.test(q)&&
      !/avisado|llamado/.test(q))return 'Entiendo. Aún no sé si viene una ambulancia.'
   const negado=/no (?:dare|daremos|pasare|pasaremos|cursare|cursaremos) (?:el |un )?aviso|(?:no|todavia no|aun no) (?:he|hemos|se ha|voy a|vamos a) (?:avis|llam|contact|moviliz|envi|comprob|verific)|sin (?:haber )?(?:avisar|llamar)/.test(q)
   const realizado=hablado||/(?:he|hemos|se ha) (?:avisado|llamado|contactado|movilizado|enviado|comprobado|verificado)|acabo de (?:avisar|llamar|contactar)/.test(q)
   const oferta=/quiere que|desea que|le parece (?:bien )?si|puedo (?:avisar|llamar|comprobar)|le gustaria que/.test(q)
   const compromiso=avisoFuturo||/voy a|vamos a|me encargo|nos encargamos|avisare|llamare|llamaremos|contactare|comprobare|verificare|lo revisare|lo hare yo|volvere a/.test(q)
   const sinRespuesta=/no (?:me |nos )?(?:han? )?(?:contest|respond|cogido|descolg)|nadie (?:contest|respond|descolg)|sin respuesta|no (?:he podido|pude|consegui) (?:hablar|contactar)/.test(q)
   const intento=sinRespuesta&&/marque|marcado|llam|contact|rectific|corrijo|equivoque|intent|avis|hablar/.test(q)
   if(!interrogativa&&intento&&!oferta&&!negado){
     const rectificacion=intentoFallido(a,q,destino)
     if(rectificacion)return rectificacion
   }
   const clave=cita?'comprobar la cita':retorno?'devolver la llamada':destino||((negado||pregunta||/rectifico|me (?:corrijo|equivoque)/.test(q))&&!/a nadie/.test(q)?a.ultimoAcuerdo:null)||'aviso'
   const familiar=['hija','contacto'].includes(clave)
   const gestion=['comprobar la cita','devolver la llamada'].includes(clave)?clave:clave==='aviso'?'gestionar el aviso':'avisar a '+({hija:'mi hija',contacto:'mi contacto','unidad móvil':'la unidad móvil','servicio técnico':'los técnicos','ayuda sanitaria':'los servicios de emergencia'})[clave]
   if(interrogativa&&!oferta&&!/ha llegado|esta (?:ya )?aqui|en camino/.test(q)){
     const respuesta=consulta(memoria,q)
     if(respuesta){
       // Conservar la fórmula breve de recapitulación de una oferta aceptada.
       if(/quedamos|acordamos/.test(q)&&Object.keys(memoria).length===1&&memoria[a.ultimoAcuerdo]?.estado==='oferta aceptada')
         return 'Quedamos en que usted iba a '+memoria[a.ultimoAcuerdo].gestion+'.'
       return respuesta
     }
   }
   const recordar=(estado)=>{
     const destinatario=({
       hija:id==='ESC-1-02'||/elena/.test(q)?'mi hija Elena':'mi hija',
       contacto:/familiar/.test(q)?'mi familiar':'mi contacto',
       'ayuda sanitaria':/112/.test(q)?'el 112':'el servicio de emergencias',
       'unidad móvil':'la unidad móvil','servicio técnico':'el servicio técnico'
     })[clave]
     const recepcion=!!destinatario&&estado==='realizada según el operador'&&recibido
     const hora=retorno?q.match(/\ba las? ((?:[01]?\d|2[0-3]):[0-5]\d)\b/)?.[1]:undefined
     if(!a.acuerdos)a.acuerdos={}
     a.ultimoAcuerdo=clave
     a.acuerdos[clave]={gestion,estado,turno:a.chat.length,responsable:'operador',destinatario,recepcion,hora}
   }
   // La confirmación puede llegar en un turno posterior. No cambiar de
   // destinatario si solo se dice «me ha confirmado» y hay varios avisos.
   if(!interrogativa&&!realizado&&!intento&&/confirmado la recepcion|recibio el aviso|ha recibido el aviso/.test(q)&&!/\b(?:si|sin confirmar)\b/.test(q)){
     const avisos=Object.keys(memoria).filter(k=>memoria[k].gestion.startsWith('avisar'))
     const k=destino||(avisos.length===1?avisos[0]:null)
     const previo=memoria[k]
     if(previo&&previo.destinatario){
       const recibio=!/\b(?:no|sin|pendiente|duda)\b/.test(q)
       if(!recibio&&!/rectifico|me corrijo|no (?:ha recibido|recibio)/.test(q))return
       a.ultimoAcuerdo=k
       memoria[k]={...previo,turno:a.chat.length,recepcion:recibio,estado:recibio?'realizada según el operador':'pendiente'}
       return recibio?'Gracias por confirmármelo.':'Entiendo, queda pendiente.'
     }
   }
   if((accion||cita||retorno)&&negado&&!interrogativa){
     if(/a nadie/.test(q)){
       for(const [k,v] of Object.entries(memoria))if(v.gestion.startsWith('avisar'))delete memoria[k]
     }
     recordar('pendiente')
     return /en camino|ya viene|alguien viene/.test(q)?'No, no me ha dicho que venga nadie.':'De acuerdo, avíseme cuando lo haga.'
   }
   if(!interrogativa&&!oferta&&intento&&destino){
     recordar('intento sin respuesta')
     return 'Entiendo, no ha conseguido hablar con nadie.'
   }
   if((accion||cita||retorno)&&realizado&&!interrogativa&&!oferta){
     recordar('realizada según el operador')
     return cita?'Gracias por comprobarlo.':'Gracias por ocuparse del aviso.'
   }
   if((accion||cita||retorno)&&(oferta||compromiso&&!interrogativa)){
     if(oferta&&memoria[clave]?.estado==='realizada según el operador')return 'Me dijo que ya se había ocupado de eso.'
     if(id==='ESC-6-01'&&familiar&&!/si hace falta/.test(q)){
       recordar('rechazada')
       return 'Gracias, no hace falta. Elena viene esta tarde.'
     }
     if(id==='ESC-3-06'&&familiar)return 'Prefiero contarle primero lo ocurrido y después decidir.'
     if(oferta&&id==='ESC-1-02'&&familiar){
       recordar('oferta aceptada')
       return 'Sí, por favor, avise a mi hija Elena.'
     }
     if(oferta&&id==='ESC-3-04'&&familiar){
       recordar('oferta aceptada')
       return 'Sí, me tranquilizaría que avisara a mi contacto.'
     }
     if(oferta&&!cita&&!retorno){
       if(!familiar)return
       return '¿A quién tiene pensado avisar?'
     }
     if(/si hace falta|si fuera necesario|si es necesario/.test(q)){
       recordar('condicional')
       return 'Usted se encargaría si hiciera falta.'
     }
     recordar(oferta?'oferta aceptada':'comprometida')
     return cita?'Gracias, espero a que usted lo compruebe.':retorno?'De acuerdo, esperaré su llamada.':'Gracias, queda usted en ocuparse.'
   }
   if(/(?:ha llegado|esta (?:ya )?aqui|ya (?:ha venido|esta en casa)|en camino|esta viniendo)/.test(q)&&destino&&memoria[destino]){
     if(id==='ESC-6-01'&&familiar)return 'Elena viene esta tarde. Ahora estoy sola.'
     if(id==='ESC-1-02'&&familiar)return 'No, mi hija no está aquí conmigo.'
     return 'No puedo confirmar que haya llegado nadie.'
   }
   if(/(?:ha|he|han) (?:ya )?(?:comprobado|llamado)|(?:lo ha|lo he) hecho|que (?:habia|habia quedado|quedo) (?:usted )?en hacer|que (?:le )?dije que|quien (?:va a |iba a |se |debe |tiene que )?(?:avis|llam|encarg|ocup|comprob)|a quien le toca|en que (?:hemos quedado|quedamos)|que (?:le )?(?:prometi|acordamos)|ya (?:le |la |lo )?(?:han|ha|he) (?:avis|llam|comprob)|(?:esta|ha sido) (?:ya )?avisad|ha avisado|he avisado/.test(q)){
     const item=(!destino&&!cita&&!retorno?memoria[a.ultimoAcuerdo]:memoria[clave])
     if(!item){
       if(/quien (?:ha |ha sido quien ha )?(?:llamado|avisado)/.test(q)&&!destino)return
       return 'No recuerdo que hayamos acordado eso.'
     }
     if(item.estado==='intento sin respuesta')return resumen(item)
     if(item.estado==='rechazada')return 'Le dije que por ahora no hacía falta.'
     if(item.estado==='pendiente')return 'Me dijo que aún estaba pendiente.'
     if(item.estado==='condicional')return 'Usted se encargaría si fuese necesario.'
     if(item.estado==='realizada según el operador')return 'Me dijo que ya se había ocupado de '+item.gestion+'.'
     return 'Quedamos en que usted iba a '+item.gestion+'.'
   }
 }
 function identidad(a,q,id){
   const nombre=/como se llama usted|su nombre|con quien (?:estoy hablando|hablo|tengo el gusto)|quien me (?:esta escuchando|escucha|atiende)|quien (?:me habla|esta hablando|habla|contesta)|es usted (?:la persona )?titular/.test(q)
   if(id==='ESC-8-05'||id==='ESC-8-08'){
     const apoyo=id==='ESC-8-05'?'mi vecina':'la persona que vive conmigo'
     if(/usted es la titular|hablo con la titular/.test(q))return 'Sí, soy yo, '+a.person+'.'
     if(id==='ESC-8-05'&&/relacion|parentesco/.test(q))return 'Es mi vecina. Me ha ayudado a pulsar.'
     if(/puls|ayudo/.test(q)&&/quien.*avis/.test(q)&&/familia|contacto/.test(q)){
       const aviso=a.acuerdos?.contacto
       const autor=aviso?.estado==='realizada según el operador'?'Usted me dijo que avisó a mi familiar.':aviso?resumen(aviso):'No sé quién avisó a mi familiar.'
       return 'Me ayudó a pulsar '+apoyo+'. '+autor
     }
     if(nombre||/vecin|conviv|titular|relacion|quien (?:pulso|aviso|esta con)|sin compania|sol[ao]\b|acompan/.test(q))
       return nombre?'Soy '+a.person+'. Me ha ayudado '+apoyo+'.':'Estoy con '+apoyo+'. Me ha ayudado a avisar.'
     if(id==='ESC-8-08'&&(q.split(/\s+/).length>16||(q.match(/\?/g)||[]).length>1))return '¿Me lo puede preguntar de una cosa en una?'
   }
   if(nombre&&!/su hija|su madre|su contacto|su familiar/.test(q))return 'Soy '+a.person+'.'
 }
 return {abrir,historial,contexto,acuerdo,identidad,resumen}
})()
