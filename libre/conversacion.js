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
 return {responder}
})()
