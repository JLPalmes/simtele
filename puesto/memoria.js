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
 function contexto(a){
   const items=Object.values(a.acuerdos||{})
   if(!items.length)return ''
   return ' El operador ha comunicado lo siguiente, sin que puedas verificar resultados: '+
     items.map(x=>x.gestion+' ('+x.estado+')').join('. ')+'. No confundas un aviso con una llegada.'
 }
 const destinos=[
   [/ambulancia|112|emergencias|sanitari/,'ayuda sanitaria'],
   [/unidad movil/,'unidad móvil'],
   [/tecnico|averia/,'servicio técnico'],
   [/hija|elena/,'hija'],
   [/contacto|familiar|familia/,'contacto']
 ]
 function acuerdo(a,q,id){
   const memoria=a.acuerdos||{}
   q=q.replace(/(?:yo )?me (?:ocup[oé]|hare cargo) de /g,'me encargo de ')
      .replace(/si (?:fuese|fuera|es) (?:preciso|necesario)/g,'si hace falta')
      .replace(/(?:lo )?haria yo/g,'me encargo yo')
      .replace(/no (?:he|hemos) hecho (?:ninguna )?llamada/g,'no he llamado a nadie')
      .replace(/a quien (?:iba|voy) (?:yo )?a (?:llamar|avisar)/g,'en que quedamos')

   const cita=id==='ESC-6-02'&&/comprob|consult|verific|confirmar|revisar/.test(q)
   const retorno=/volver a llamar|llamarle (?:luego|despues|mas tarde)|volvere a llamar|devolverle la llamada/.test(q)
   const destino=destinos.find(([test])=>test.test(q))?.[1]
   const accion=/avis|llam|contact|moviliz|enviar|enviado|encarg|gestion|comunicar/.test(q)
   const pregunta=/^[¿?]|^(?:me|le) (?:ha|han) |^(?:quien|cuando|como|ya ha|ya se ha|ha |han )/.test(q)
   const negado=/(?:no|todavia no|aun no) (?:he|hemos|se ha|voy a|vamos a) (?:avis|llam|contact|moviliz|envi|comprob|verific)|sin (?:haber )?(?:avisar|llamar)/.test(q)
   const realizado=/(?:he|hemos|se ha) (?:avisado|llamado|contactado|movilizado|enviado|comprobado|verificado)|acabo de (?:avisar|llamar|contactar)/.test(q)
   const oferta=/quiere que|desea que|le parece (?:bien )?si|puedo (?:avisar|llamar|comprobar)|le gustaria que/.test(q)
   const compromiso=/voy a|vamos a|me encargo|nos encargamos|avisare|llamare|llamaremos|contactare|comprobare|verificare|lo revisare|lo hare yo|volvere a/.test(q)
   const clave=cita?'comprobar la cita':retorno?'devolver la llamada':destino||((negado||pregunta||/rectifico|me (?:corrijo|equivoque)/.test(q))&&!/a nadie/.test(q)?a.ultimoAcuerdo:null)||'aviso'
   const familiar=['hija','contacto'].includes(clave)
   const gestion=['comprobar la cita','devolver la llamada'].includes(clave)?clave:clave==='aviso'?'gestionar el aviso':'avisar a '+({hija:'mi hija',contacto:'mi contacto','unidad móvil':'la unidad móvil','servicio técnico':'los técnicos','ayuda sanitaria':'los servicios de emergencia'})[clave]
   const recordar=(estado)=>{
     if(!a.acuerdos)a.acuerdos={}
     a.ultimoAcuerdo=clave
     a.acuerdos[clave]={gestion,estado,turno:a.chat.length}
   }
   if((accion||cita||retorno)&&negado&&!pregunta){
     if(/a nadie/.test(q)){
       for(const [k,v] of Object.entries(memoria))if(v.gestion.startsWith('avisar'))delete memoria[k]
     }
     recordar('pendiente')
     return /en camino|ya viene|alguien viene/.test(q)?'No, no me ha dicho que venga nadie.':'De acuerdo, avíseme cuando lo haga.'
   }
   if((accion||cita||retorno)&&realizado&&!pregunta&&!oferta&&!q.includes('?')){
     recordar('realizada según el operador')
     return cita?'Gracias por comprobarlo.':'Gracias por ocuparse del aviso.'
   }
   if((accion||cita||retorno)&&(oferta||compromiso&&!pregunta)){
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
     if(nombre||/vecin|conviv|titular|relacion|quien (?:pulso|aviso|esta con)|sin compania|sol[ao]\b|acompan/.test(q))
       return nombre?'Soy '+a.person+'. Me ha ayudado '+apoyo+'.':'Estoy con '+apoyo+'. Me ha ayudado a avisar.'
     if(id==='ESC-8-08'&&(q.split(/\s+/).length>16||(q.match(/\?/g)||[]).length>1))return '¿Me lo puede preguntar de una cosa en una?'
   }
   if(nombre&&!/su hija|su madre|su contacto|su familiar/.test(q))return 'Soy '+a.person+'.'
 }
 return {abrir,historial,contexto,acuerdo,identidad}
})()
