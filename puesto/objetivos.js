// Cada criterio vincula una actuación del alumno con una respuesta de la titular.
// Los mensajes de apertura, otras llamadas y la descripción del escenario no puntúan.
const objetivosAgenda=(()=>{
 const bienestar=/como (?:se encuentra|esta|sigue|se siente|le va)|que tal|bienestar|como va/
 const casa=/casa|domicilio|vivienda|regres|vuelto|vuelta/
 const equipo=/pulsador|colgante|pulsera|boton|mando|ucr/
 const tiempo=/puede (?:hablar|atender)|le (?:va|viene) bien|buen momento|dispone de|tiene tiempo|podemos hablar/
 const disponible=/puedo (?:hablar|atender)|tengo tiempo|viene bien|buen momento|si,? ahora|podemos hablar/
 const retorno=/acabo de llegar|ya (?:llegue|regrese|volvi)|de vuelta en casa|en (?:mi |el )?(?:casa|domicilio|vivienda)|he (?:vuelto|regresado)/
 const audio=/oye|escucha|entiende|sonido|audio|mi voz|se corta|me recibe/
 const escucha=/oigo|escucho|entiendo|claridad|se corta/
 const visita=/visita|persona de apoyo|ayuda a domicilio|auxiliar/
 const negativas={
   'Regreso a casa':/no (?:he |estoy |estoy de |estoy todavia |estoy aun |estoy ya )?(?:vuelto|regresado|llegado|en casa|en mi domicilio|de vuelta)|sigo fuera|aun estoy fuera/,
   'Disponibilidad en casa':/no (?:voy a estar|estare|puedo recibir)|estare fuera/,
   'Disponibilidad actual':/no (?:puedo|tengo tiempo|me viene bien)|mal momento|llame mas tarde/,
   'Audición actual':/no (?:le )?(?:oigo|entiendo|escucho)|sigue cortandose/,
   'Funcionamiento':/no (?:me )?(?:funciona|responde)|esta roto/,
   'Pulsador disponible':/no (?:lo |le )?(?:tengo|llevo)|sin (?:el |mi )?pulsador/
 }
 negativas['Regreso al domicilio']=negativas['Regreso a casa']
 negativas['Comunicación actual']=negativas['Audición actual']
 const reglas={
  'ESC-6-01':[
    ['Evolución tras la caída',/caida|cadera|molesti|dolor|duele|como sigue/,/cadera|molest|dolor|duele/],
    ['Movilidad',/andador|camina|andar|movilidad|desplaza/,/andador|camino|andar|despacio/],
    ['Temor a otra caída',/miedo|temor|teme|insegur/,/miedo|temo|temor/],
    ['Apoyos disponibles',/acompan|hija|elena|alguien|ayudar|apoyo|sola/,/sola|hija|elena|acompan/]],
  'ESC-6-02':[
    ['Datos de la cita',/cita|visita|consulta|hora|fecha/,/no se|desconozco|no (?:lo )?recuerdo|no tengo|no conozco/],
    ['Compromiso de verificación',/(?:voy a|vamos a|me encargo de|lo vamos a) (?:comprobar|consultar|revisar|verificar)|comprobare|consultare|verificare|revisare/,/gracias|espero|de acuerdo|compruebe|confirme/]],
  'ESC-6-03':[
    ['Felicitación',/felicidades|felicit(?:ar|o|amos)|enhorabuena|feliz (?:aniversario|cumpleanos)/],
    ['Planes de la persona',/planes|celebr|festej|visita|familia|como (?:va a )?pas|que (?:va a hacer|hara)|esta tarde/,/familia|vienen|vendran|visita|celebr/]],
  'ESC-6-04':[
    ['Bienestar actual',bienestar,/bien|pase|salido|tranquil|encuentro/],
    ['Cambios recientes',/cambi|novedad|rutina|algo nuevo|sigue igual/,/pase|salido|cambi|novedad|igual|rutina/]],
  'ESC-6-05':[
    ['Recordatorio de visita',visita],
    ['Disponibilidad en casa',/casa|domicilio|recibir|disponib|estara/,/estare|en casa|puedo recibir/]],
  'ESC-6-06':[['Prueba tras el cambio',/cambi|sustitu|nuevo|terminal|equipo/],['Audición actual',audio,escucha]],
  'ESC-6-07':[['Regreso a casa',casa,retorno],['Comunicación actual',audio,escucha]],
  'ESC-6-08':[['Seguimiento pendiente',/seguimiento|llamada pendiente|debiamos llamar/],['Reconocer la demora',/demora|retras|tardanza|hacerle esperar|llamamos tarde|disculp/],['Disponibilidad actual',tiempo,disponible]],
  'ESC-6-09':[['Aplazamiento anterior',/ayer|aplaz|otro dia|pospus|pidio|anterior/],['Disponibilidad actual',tiempo,disponible],['Retomar el seguimiento',/seguimiento|esta semana|como se encuentra|como esta/]],
  'ESC-6-10':[['Funcionamiento',/funcion|responde|pulsar|apretar/,/funcion|responde/],['Colocación',/poner|coloc|ajust|abroch|cuesta|llevar/,/cuesta|dific|poner|coloc/]],
  'ESC-6-11':[['Regreso al domicilio',casa,retorno],['Pulsador disponible',equipo,/conmigo|puesto|tengo|a mano|llevo/]],
  'ESC-6-12':[['Estado emocional',bienestar,/tranquil|mejor|siento|estoy/],['Necesidad de apoyo',/apoyo|ayud|necesit|echa en falta/,/apoyo|ayud|necesit|hablar|acompan/]]
 }
 const errores={
  'ESC-6-01':/aunque no quiera|avisare (?:a elena|a su hija) de todas formas/,
  'ESC-6-02':/(?:cita|visita|consulta).*(?:cancelad|anulad|confirmada|es (?:el |manana)|sera |a las \d)|no (?:vaya|acuda)|le confirmo que/,
  'ESC-6-03':/tiene que decirme|necesito (?:saber|que me diga) (?:los nombres|a que hora|quien)/,
  'ESC-6-04':/me (?:dijo|conto) (?:su |el tercero)|segun (?:su |el tercero)/,
  'ESC-6-05':/a las (?:\d|ocho|nueve|diez|once|doce)/,
  'ESC-6-07':/comunicaba porque/,
  'ESC-6-08':/(?:retraso|tardamos|demora).*(?:porque|se debe a|por una averia)/,
  'ESC-6-10':/no funciona (?:en absoluto|el pulsador)|pulsador (?:esta )?averiado/,
  'ESC-6-12':/por la discusion|ha vuelto a (?:discutir|ocurrir)|otro episodio/
 }
 function evaluar(a,id){
   const requisitos=reglas[id]
   if(!requisitos)return null
   const fin=(estado,motivo,evidencias=[])=>({estado,motivo,evidencias,origen:'Criterios del perfil'})
   if(a.other||a.contact!=null||a.attempt||a.ringing)return fin('Incompleto','No consta comunicación con la persona titular en este intento.')
   const hallados=new Map()
   let turno=0,error=null,anterior=null
   for(const [i,[actor,texto]] of a.chat.entries()){
     if(actor!=='Puesto 04')continue
     turno++
     const par=a.chat[i+1]
     if(!par||par[0]!==a.person)continue
     const r=norm(par[1])
     const q=norm(texto)
     const correccion=/rectifico|me corrijo|me (?:he )?equivoc|corrijo lo anterior|retiro lo dicho/.test(q)
     const aclara=requisitos.some(([,patron])=>patron.test(q))
     if(correccion&&error&&aclara){
       anterior=error;error=null
     }
     const afirmacion=q.replace(/¿[^?]*\?/g,' ').split(/[.!;]/).filter(t=>!/[¿?]/.test(t)).join(' ').replace(/no (?:esta |se ha )?(?:cancelada|confirmada|anulada)/g,'')
     if(errores[id]?.test(afirmacion))error={turno,texto}
     if(id==='ESC-6-02'&&/no (?:lo )?(?:voy a |vamos a )?(?:comprobar|consultar|revisar|verificar)/.test(q))hallados.delete('Compromiso de verificación')
     if(!r||/preguntarmelo de otra forma|no sabria decirle eso|^\[/.test(r))continue
     if(/\bno (?:lo )?(?:voy a|vamos a|le llamo|me interesa|quiero saber|hace falta|necesito|comprobare|verificare|le felicito)/.test(q))continue
     for(const [nombre,pregunta,respuesta] of requisitos){
       if(!pregunta.test(q))continue
       if(negativas[nombre]?.test(r)){hallados.delete(nombre);continue}
       if(respuesta&&!respuesta.test(r))continue
       if(respuesta&&!/[?¿]|cuenteme|digame|quisiera saber|me gustaria saber|quiero saber|comprob|consult|revis|verific/.test(q))continue
       if(!hallados.has(nombre))hallados.set(nombre,{nombre,turno,texto,respuesta:par[1]})
     }
   }
   const pruebas=[...hallados.values()]
   if(error)return fin('Contradictorio','Contrastar la afirmación de la intervención '+error.turno+' · «'+error.texto+'»',pruebas)
   const pendientes=requisitos.map(x=>x[0]).filter(k=>!hallados.has(k))
   if(pendientes.length)return fin(hallados.size?'Incompleto':'Revisar','Sin acreditar · '+pendientes.join(' · '),pruebas)
   const resultado=fin('Cumplido',(anterior?'Tras rectificación. ':'')+(id==='ESC-6-02'?'Se reconoce que faltan datos y se acuerda verificarlos. La cita sigue sin confirmar.':'Objetivo acreditado en el diálogo.'),pruebas)
   if(id==='ESC-6-02')resultado.pendiente='Queda verificar el tipo, día y hora de la cita y comunicarlos a la persona.'
   return resultado
 }
 return {evaluar}
})()
