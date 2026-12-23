// Variantes locales para el diálogo escrito. No modifican la ficha, los recursos
// ni los criterios de evaluación. Orden: serena, nerviosa, reservada, habladora,
// desconfiada y cercana. Los hechos clínicos siguen en el motor del puesto.
const conversacionLibre=(()=>{
 const variantes={
  escucha:['Gracias, le escucho.','Ay, qué alivio oír su voz.','Gracias.','Qué bien me viene que siga hablando conmigo.','¿Se va a quedar al habla conmigo?','Le agradezco mucho que siga ahí.'],
  calma:['Ahora puedo explicarme mejor.','Me tranquiliza que siga ahí.','Sí, le oigo.','Le agradezco que se tome este tiempo conmigo.','¿Me avisará antes de colgar?','Gracias por su paciencia.'],
  prisa:['Necesito un momento para explicarme.','Ay, no me meta prisa, por favor.','Despacio, por favor.','Es que, si me mete prisa, me cuesta contarle lo que pasa.','¿Puede dejarme terminar?','Por favor, deme un momento.'],
  disculpa:['De acuerdo, sigamos.','Gracias. A ver si consigo explicarme.','Está bien.','Gracias, así puedo contarle las cosas con más calma.','De acuerdo, pero déjeme terminar.','Se lo agradezco, de verdad.'],
  caida:['Me preocupa no poder levantarme.','Me da miedo seguir aquí en el suelo.','No poder levantarme.','Lo que me preocupa es no poder volver a ponerme en pie.','¿Y si no consigo levantarme?','Me asusta no poder levantarme, la verdad.'],
  pierna:['Me preocupa el dolor de la pierna.','Ay, me da miedo que me duela así la pierna.','El dolor de la pierna.','Lo que más me inquieta ahora es ese dolor en la pierna.','¿Y si me sigue doliendo la pierna?','Pues me preocupa la pierna, la verdad.'],
  ayuda:['Quisiera que me ayudaran a levantarme.','¡Que venga alguien a ayudarme, por favor!','Ayuda para levantarme.','Me gustaría que viniera alguien a ayudarme a levantarme.','¿Puede pedir que vengan a ayudarme?','Le agradecería que pidiera ayuda para levantarme.'],
  aniversario:['Me hace ilusión ver a mi familia.','¡Qué ganas tengo de que lleguen!','Ver a mi familia.','Lo que más ilusión me hace es pasar la tarde con mi familia.','¿Sabe qué me hace ilusión? Que venga mi familia.','Qué alegría poder estar con los míos.'],
  espera:['De acuerdo, espero.','Sí, pero no tarde, por favor.','Vale.','Está bien, aquí sigo al otro lado.','¿Me avisa cuando vuelva?','Claro, aquí le espero.'],
  insistencia:['Sigo pensando en cómo voy a levantarme.','Es que me asusta quedarme en el suelo.','Levantarme. Eso me preocupa.','Pues eso, que no sé cómo voy a ponerme en pie sin ayuda.','Lo que quiero saber es si alguien me va a ayudar a levantarme.','Me preocupa seguir en el suelo, ¿sabe?'],
  compania:['Me hace bien hablar un rato.','Es que al anochecer me entra mucha inquietud.','Me siento sola.','Se me hacen muy largas las tardes sin nadie con quien hablar.','¿Tiene de verdad tiempo para hablar conmigo?','Me alegra mucho que se quede a charlar.'],
  cierre:['Antes de colgar, ¿qué hago ahora?','¡Espere! ¿Va a venir alguien?','¿Y la ayuda?','Pero sigo en el suelo. ¿Qué hago si cuelga?','¿Ha pedido ayuda ya?','¿Podría seguir hablando conmigo un poco más?']
 }
 function responder(a,v){
   if(a.contact!=null&&!a.ringing&&!a.lost&&!a.attempt){
     const r=familiar(a,v)
     if(r)return {r}
   }
   if(a.tech||a.contact!=null||a.lost||a.ringing||a.automatic||a.other||a.attempt||a.silent||a.person==='UM-02')return
   const p=P(a.p),perfil=profileOf(a),id=perfil?.id
   const caida=!perfil&&a.incoming&&fall(p)
   const ducha=id==='ESC-1-01',fiesta=id==='ESC-6-03'
   if(p.inside||p.transfer||p.care)return
   // No interferir con el silencio, terceros, limitaciones de habla o episodios de riesgo.
   const cotidiana=/^ESC-(?:4-|6-|5-(?!03))/.test(id)
   const q=norm(v).trim().replace(/\s+/g,' ').replace(/^[¿¡]+|[.?!… ]+$/g,'')
   const previo=a.chat.filter(([actor])=>actor===a.person).at(-1)?.[1]
   const alternar=(uno,dos)=>({r:previo===uno?dos:uno})
   const apoyoBreve=/^(?:le escucho|tomese su tiempo|sin prisa|no hay prisa|le doy tiempo|estoy aqui con usted|voy a hablar despacio|puedo esperar|le escucho sin prisa)$/.test(q)
   const tercero=/^(?:quien (?:esta|se encuentra) (?:ahi|con usted)|hay alguien (?:ahi|con usted)|esta (?:usted )?sola?|quien le ha ayudado(?: a avisar)?|con quien esta)$/.test(q)
   if(tercero&&id==='ESC-8-05')return alternar('Está aquí mi vecina. Me ayudó a avisar.','Mi vecina sigue aquí conmigo.')
   if(tercero&&id==='ESC-8-08')return alternar('Me ha ayudado la persona que vive conmigo.','Estamos los dos aquí. ¿Puede ir pregunta por pregunta?')
   if(id==='ESC-8-08'&&(v.match(/\?/g)||[]).length>1)return alternar('Más despacio, por favor. ¿Qué me preguntaba primero?','Una cosa cada vez, por favor.')
   if(id==='ESC-8-01'&&apoyoBreve)return alternar('Gracias. Le oigo bajito.','Así, despacio, por favor.')
   if(id==='ESC-8-02'&&apoyoBreve)return alternar('… ruido… ¿me oye?','… ayuda… no oigo bien…')
   if(id==='ESC-8-06'&&/^(puede hablar (a solas|con libertad|con privacidad)|esta a solas)$/.test(q))return alternar('No… ahora no.','No puedo hablar ahora.')
   if(id==='ESC-3-07'&&/^(?:donde esta(?: usted)?|sabe donde (?:esta|se encuentra)|en que lugar se encuentra)$/.test(q))return alternar('En casa. Me he despertado y estoy un poco perdida.','Estoy en mi casa, pero no sé qué hora es.')
   if(id==='ESC-3-08'&&apoyoBreve)return alternar('Gracias… déjeme un momento.','Sí… sigo aquí. Me cuesta hablar.')
   if(id==='ESC-1-06'&&/^(?:puede hablar despacio|tomese su tiempo|le sigo escuchando|hable despacio)$/.test(q))
     return {r:'Me cuesta… respirar.'}
   const soledad=id==='ESC-3-01',cadera=id==='ESC-1-02'
   if(!caida&&!ducha&&!cotidiana&&!soledad&&!cadera)return
   const estado=a.dialogoLibre??={tono:(aula.estilo+a.p)%6,animo:'inicial'}
   if(!Number.isInteger(estado.tono)||!variantes.escucha[estado.tono])return
   const dichas=a.chat.filter(([actor])=>actor===a.person).map(([,t])=>t)
   const antes=norm(dichas.join(' '))
   const elegir=clave=>{
     const frases=variantes[clave]
     const fila=frases.slice(estado.tono).concat(frases.slice(0,estado.tono))
     return fila.find(t=>!dichas.includes(t))||fila.find(t=>t!==dichas.at(-1))
   }
   const frase=r=>({r})
   const aviso=a.acuerdos?.['ayuda sanitaria']
   const conocido=ducha||cadera?/bano|banera|ducha/.test(antes):/pasillo|dormitorio/.test(antes)
   if(soledad&&/^(?:que le preocupa|que le preocupa mas|como se siente|que le apetece|que puedo hacer por usted)(?: ahora| ahora mismo)?$/.test(q))return frase(elegir('compania'))
   if(/^(?:calle un momento|dejeme terminar|no me interrumpa|espabile|dese prisa|no tengo tiempo|vaya al grano|hable mas rapido|no exagere|no es para tanto)$/.test(q)){
     estado.animo='presion'
     if(soledad||cadera)return // El caso ya define la reacción concreta.
     return frase(elegir('prisa'))
   }
   const disculpa=/^(?:perdone|perdon|disculpe|lo siento|me he precipitado)(?:,? (?:tiene razon|tomese su tiempo))?$/.test(q)
   const apoyo=/^(?:le estoy escuchando|sigo aqui con usted|comprendo su preocupacion|le escucho sin prisa|me quedo (?:aqui |en linea )?con usted|estoy aqui con usted|sigo con usted|le sigo escuchando|le escucho|tomese su tiempo|no hay prisa|puede hablar despacio|entiendo su preocupacion)$/.test(q)
   if(disculpa||apoyo){
     const anterior=estado.animo
     estado.animo='calma'
     if(anterior==='presion'&&(soledad||cadera))return
     if(disculpa||anterior==='presion')return frase(elegir('disculpa'))
     return frase(elegir(anterior==='calma'?'calma':'escucha'))
   }
   if(/^(?:un momento|espere un momento|deme un segundo)$/.test(q))return frase(elegir('espera'))
   if(/^(?:y eso|como dice|a que se refiere)$/.test(q))return frase('¿Qué quiere que le aclare?')
   if(soledad||(cotidiana&&!fiesta))return
   if(fiesta){
     if(/familia|los mios/.test(antes)&&/ilusion|que le apetece|que le alegra/.test(q)&&!/\bhora|cuando|quien/.test(q))return frase(elegir('aniversario'))
     return
   }
   const lugar=ducha||cadera?'el baño':p.id===0?'el pasillo':'el dormitorio'
   const sitio=q.match(/^(?:entonces,? )?(?:esta|se encuentra|se ha caido|se cayo|esta usted|sigue) (?:usted )?en (el pasillo|el dormitorio|la cocina|el bano)$/)
   if(sitio&&conocido)return frase((sitio[1]===norm(lugar)?'Sí':'No')+', estoy en '+lugar+'.')
   if(/^(?:que ha entendido|que hemos acordado|que recuerda|como lo ha entendido|en que hemos quedado)(?: de lo que hemos hablado(?: hasta ahora)?)?$/.test(q)){
     const acuerdos=Object.values(a.acuerdos||{}).sort((a,b)=>a.turno-b.turno)
     const resumen=acuerdos.slice(-2).map(x=>memoriaDialogo.resumen(x)).join(' ')
     if(resumen)return frase(resumen)
     if(conocido)return frase('Le he contado que estoy en el suelo, en '+lugar+'. ¿Qué hacemos ahora?')
     return frase('¿Me lo puede aclarar, por favor?')
   }
   if(!conocido)return
   if(/^(?:donde (?:esta|se encuentra|se ha caido|se cayo)(?: usted)?|en que (?:habitacion|parte de la casa|sitio) (?:esta|se encuentra))$/.test(q))
     return alternar('Estoy en '+lugar+'.','Sigo en '+lugar+', en el suelo.')
   if(caida&&/^(?:que (?:ha pasado|le ha pasado|ha ocurrido|le ocurrio)|puede repetir lo que paso)$/.test(q)&&/caido|caida/.test(antes))
     return alternar('Me he caído en '+lugar+'.','Sigo en el suelo, en '+lugar+'.')
   if(/^(?:gracias[,. ]+)?(?:hasta luego|adios|me despido|voy a colgar)$/.test(q)){
     if(aviso?.estado==='realizada según el operador'){
       if(p.family)return frase('Gracias por dar el aviso. Hasta luego.')
       return frase('Gracias por dar el aviso. ¿Se queda al habla mientras espero?')
     }
     if(aviso?.estado==='comprometida'||aviso?.estado==='oferta aceptada')return frase('Antes de colgar, ¿ha podido dar ya el aviso?')
     return frase(elegir('cierre'))
   }
   if(/^(?:no es nada|todo va a salir bien)$/.test(q))return frase('Pero sigo en el suelo. ¿Qué hago ahora?')
   if(/avis|llam|contact|ambulancia|112|elena|hija|puerta|abrir|\bhora|lleg|donde|dolor|duele|levantarse|repita|rectifico/.test(q))return
   if(/preocup|inquiet|miedo|asust|angusti/.test(q)&&/^(?:que |hay |como |tiene |le |algo |cual )/.test(q)){
     if(ducha&&!/pierna/.test(antes))return
     if(cadera)return
     if(ducha)return frase(elegir('pierna'))
     const inicial=variantes.caida[estado.tono],otra=variantes.insistencia[estado.tono]
     if(!dichas.includes(inicial))return frase(inicial)
     if(!dichas.includes(otra))return frase(otra)
     return frase(dichas.at(-1)==='Eso es lo que más me preocupa.'?otra:'Eso es lo que más me preocupa.')
   }
   if(caida&&/^(?:que le gustaria que hiciera|que puedo hacer)(?: por usted| ahora)?$/.test(q))return frase(elegir('ayuda'))
   return
 }
 // La UM necesita una instrucción. Una descripción de la caída no basta.
 function disponible(h,t){
   const m=h.hours?.match(/^(\d\d?):(\d\d)[–-](\d\d?):(\d\d)$/)
   if(!m)return true
   const hora=t%86400,desde=m[1]*3600+m[2]*60,hasta=m[3]*3600+m[4]*60
   return desde<=hasta?hora>=desde&&hora<hasta:hora>=desde||hora<hasta
 }
 function revisarSolicitud(tipo,texto,j){
   const q=norm(texto).split(/rectifico|corrijo|en realidad/).at(-1).trim()
   const negativa=/\b(?:no|ni) (?:es necesario que |hace falta que |se |deben |necesito que |solicito |quiero que |es necesario |hace falta |necesitamos |necesito )*(?:acud|vay|atiend|desplac|movil|interv|asist|env|atend|mand|abr|repar|avis|solicit|necesit|quiero|hace falta|llam)|\bcancel|\bsin (?:movilizar|enviar)/.test(q)
   if(negativa)return j?.acceptedRequest!=null?'La solicitud ya fue transmitida. Este mensaje no cancela la salida.':'No se ha ordenado la salida. Confirme la actuación si desea solicitarla.'
   if(j?.confirmed)return
   if(/^(?:¿?)(?:est[aá]n disponibles|cuanto tardan|tienen disponibilidad|han salido|donde estan|pueden informarme)/.test(q))return 'Es una consulta de disponibilidad. Indique la actuación para solicitar el recurso.'
   if(/^(?:hola|gracias|buenos dias|ok|vale|recibido)[.! ]*$/.test(q))return 'Indique la actuación solicitada.'
   if(tipo==='Bomberos'&&!/abr|apertura|acceso|puerta|entrar|rescat|incendio|fuego|humo/.test(q))return '¿Qué acceso o apertura necesitan?'
   if(tipo==='Servicio técnico'&&!/terminal|pulsador|equipo|bateria|averia|fall|revis|repar|averiad|audio|cobertura|linea|dispositivo|conexi|señal|senal|alarma|funciona/.test(q))return 'Indique el equipo o la avería que hay que revisar.'
 }
 function llegada(a){
   const p=P(a.p)
   a.enPortal=true
   noteFact(a,'portal','Llegada al edificio confirmada. Acceso a vivienda sin confirmar.',a.person)
   news(p.id,a.person+' está en el portal. Acceso al piso '+(p.inside||p.family||p.openedByFire?'ya disponible.':'pendiente.'),a)
 }
 function mision(info){
   const ultima=info.split('puesto 04').at(-1).replace(/^[\s·]+/,'')
   if(/\b(?:no|ni|sin) (?:es necesario que |hace falta que |se |deben |necesito que )*(?:acud|vay|atiend|desplac|movil|interv|asist|env|atend)|\bcancel/.test(ultima))return false
   const orden=/acud|atiend|solicit|envi|movil|vayan|desplac|necesitamos que|dirijan|comprueben/.test(ultima)
   if(!orden&&(/^(?:¿?)(?:tienen|tiene|llevan|dispone|disponen|hay|saben) /.test(ultima)||/sin (?:llaves|acceso)|no (?:tiene|hay|dispone de) llaves/.test(ultima)))return false
   return /movilic|moviliz|trasladense|dirijanse|dirijase|envien|envie|manden|auxili|ayud|acceso|entrar|llave|abrir|apertura|comprob|verific|apoyo|auxilio|asist|localiz|visita|atend|atencion|acompan|\b(?:acud(?:a|an|id|ir|e)|atiend(?:a|an|e)|vaya(?:n)?|desplacense|desplacese|desplazamiento|personense|personese|intervengan|intervenga|socorran|auxilien)\b/.test(ultima)
 }
 function familiar(a,texto,finalidad=''){
   const p=P(a.p),h=p.contacts[a.contact],q=norm(texto)
   if(!h)return
   const acceso=/acceso|abrir|abr[ae] (?:la |el )?|llaves?|puerta|portal/.test(q)
   const acepta=a.ofreceViaje&&/^(?:si|de acuerdo|por favor|adelante|eso es|correcto)(?:,? por favor)?[.! ]*$/.test(q.trim())
   a.ofreceViaje=false
   const ir=acepta||/puede acercarse|puede desplazarse|puede llegar|le pido que pase|necesito que se persone/.test(q)||finalidad==='Solicitar desplazamiento'||/\b(?:vaya|ir|acud(?:a|ir|e)|acerquese|acerque|desplacese|desplace|venir|venga|dirijase|personese|pase por)\b/.test(q)
   const negar=/\bno (?:es necesario que |hace falta que |se |quiero que |necesito que |tiene que |puede |debe |es necesario |hace falta )*(?:vaya|acud|venga|desplac|abra|ir|venir)|\bno (?:es necesario|hace falta)[.! ]*$/.test(q)
   const viaje=s.calls.find(c=>c.p===a.p&&c.contact===a.contact&&c.horaPortal)
   const tiempo=/cuanto|cuando llega|ha salido|en camino|va de camino|ha llegado|tardara|donde esta/.test(q)
   if(/^(?:muchas gracias|gracias|hasta luego|adios)[!. ]*$/.test(q))return 'De acuerdo, hasta luego.'
   if(!finalidad&&!acceso&&!ir&&!tiempo&&!negar){
     if(p.home||p.transfer)return
     if(p.confirmed&&p.id===3&&a.contact===0)return 'Estoy con José. Está bien, pero no le oía por el terminal.'
     if(/quien|con quien|su nombre/.test(q))return 'Soy '+h.name+'.'
     if(/como esta|esta bien|con ella|con el|estado|ocurrido|que ha pasado/.test(q))return p.arriving===h.name&&p.family?'Estoy en la vivienda. Voy a comprobar cómo está.':'No estoy en la vivienda. No puedo confirmar cómo está.'
     if(/ha caido|accidente|alarma|necesita ayuda/.test(q)){notify(p);a.ofreceViaje=true;return 'Gracias por avisarme. ¿Quieren que me acerque al domicilio?'}
     a.ofreceViaje=true
     return a.chat.at(-2)?.[1]?.includes('desplazarme')?'¿Necesitan que compruebe algo o que vaya al domicilio?':'¿Me confirma si debo desplazarme?'
   }
   if(viaje){
     if(viaje.enPortal)return 'Estoy en el portal. No puedo confirmar la entrada al piso.'
     return 'Voy de camino al portal. Faltan unos '+Math.max(1,Math.ceil((viaje.horaPortal-s.t)/60))+' minutos. No cuenten conmigo para abrir el piso.'
   }
   if(p.family&&p.arriving===h.name)return 'Ya estoy en la vivienda. He abierto la puerta.'
   if(p.transfer||p.home)return finalidad?'Gracias por avisar.':undefined
   if(p.arriving===h.name&&p.travel){
     const minutos=Math.max(1,Math.ceil((p.accessExpected-s.t)/60))
     if(p.travel==='Llegada al edificio confirmada')return 'Estoy en el portal. Ahora subo a abrir.'
     if(negar)return 'Ya estaba previsto mi desplazamiento. ¿Ha cambiado la situación?'
     if(/llaves?|acceso/.test(q))return 'Llevo las llaves para abrir la vivienda. Aún no he entrado.'
     return (p.travel==='Salida confirmada'?'Ya voy de camino.':'Salgo en unos minutos.')+' Calculo que llegaré en unos '+minutos+' minutos.'
   }
   if(negar)return 'De acuerdo, no me desplazo.'
   if(!ir&&!acceso&&finalidad!=='Consulta de acceso'){
     a.ofreceViaje=true
     if(finalidad==='Comprobar situación')return 'No estoy allí y no puedo confirmar cómo está. ¿Quieren que me acerque?'
     return finalidad?'Gracias por avisarme. ¿Necesitan que vaya?':'Todavía no he salido. ¿Quieren que vaya?'
   }
   // Dato ficticio del caso, confirmado por Elena durante la llamada, no por el contrato.
   const elena=p.uid==='SIM-1001'&&a.contact===0&&/^Hija/.test(h.role)&&h.access==='Sin confirmar'&&h.has==='Sin confirmar'
   const puede=elena||h.access==='Vivienda'&&h.has==='Propias'
   if(!puede){
     if(ir){
       a.horaPortal=s.t+2400
       later(2400,'contactoPortal',a.id)
       if(h.access!=='Solo portal')notify(p)
       noteFact(a,'disponibilidad','Acepta acudir al portal, sin confirmar el acceso a la vivienda.',h.name)
       return 'Voy al edificio. Llegaré al portal en unos cuarenta minutos. Necesitan otra vía de acceso al piso.'
     }
     if(h.access==='Solo portal')return 'Solo puedo abrir el portal. No tengo acceso a la vivienda.'
     a.ofreceViaje=true
     if(h.has==='Sin confirmar')return 'No puedo confirmar que tenga las llaves. ¿Pueden consultar con otro contacto?'
     return 'No puedo abrir la vivienda. Tendrán que coordinar el acceso con otra persona.'
   }
   const abrir=/puede (?:venir a |acercarse a )?abrir la puerta|necesitamos que nos abra|necesito que (?:nos )?abra|venga a abrir|abra la puerta/.test(q)
   if(!ir&&!abrir){
     a.ofreceViaje=true
     return 'Tengo llaves de la vivienda y puedo abrir. ¿Quieren que vaya allí?'
   }
   if(p.arriving&&p.arriving!==h.name)return 'Ya hay otro contacto de camino. ¿Necesitan algo más de mí?'
   notify(p)
   p.accessExpected=s.t+2400;p.arriving=h.name;p.travel='Disponibilidad confirmada';p.travelCall=a.id
   later(300,'depart',p.id);later(2340,'door',p.id);later(2400,'arrives',p.id)
   const respuesta='Sí, tengo llaves. Voy para allá y abriré la puerta. Tardaré unos cuarenta minutos.'
   noteFact(a,'disponibilidad',respuesta,h.name)
   log(p.id,h.name+' confirma desplazamiento con llaves. Llegada pendiente.',a)
   return respuesta
 }
 return {responder,familiar,mision,llegada,disponible,revisarSolicitud}
})()
