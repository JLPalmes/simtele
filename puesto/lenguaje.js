// Cada regla conoce solo los hechos de su perfil. Las preguntas abreviadas
// pueden recuperar un referente de la conversación actual.
const lenguaje=(()=>{
 const apertura=/cuenteme|digame que|que (?:le )?(?:ha pasado|ha ocurrido|ha sucedido|esta ocurriendo|sucede|pasa|ocurre|ha motivado)|por que (?:ha )?puls|en que (?:le )?puedo ayudar|motivo (?:de|del) (?:la )?(?:alarma|aviso)/
 function abierta(p,q){
   return apertura.test(q)||p.route==='Agenda'&&/le llamo por|le llamamos por|como (?:le )?va|que tal (?:va|le va)/.test(q)
 }
 function reciente(a){
   return a.chat.slice(0,-1).filter(([actor])=>actor===a.person||actor==='Puesto 04').slice(-2).map(([,s])=>norm(s)).join(' ')
 }
 function precisar(a,p,q){
   const id=p.id
   if(/hasta pronto|nos despedimos|que tenga (?:un )?buen dia|hasta la proxima/.test(q)&&!q.includes('?'))return 'Gracias por atenderme. Hasta luego.'
   if(/(?:me escucha|me oye|me esta oyendo|le llega (?:bien )?mi voz|me recibe|me entiende|me escucha con claridad)(?: (?:ahora|bien|claramente))*[?.! ]*$/.test(q)){
     if(id==='ESC-5-03')return 'Oigo su voz a ratos, se corta.'
     if(id==='ESC-8-01')return 'Muy bajito. Hable despacio, por favor.'
     return 'Sí, le oigo.'
   }
   // Las respuestas a preguntas de seguimiento dependen de lo ya dicho.
   if(p.route==='Agenda'&&a.chat.length<=2&&/viene bien (?:hablar|que le llame)|podemos (?:hablar|charlar)|tiene (?:un momento|un minuto)|buen momento para hablar/.test(q)
      && !/otra vez|manana|luego|mas tarde|volver|proxim|de nuevo|a las/.test(q))return 'Sí, ahora puedo hablar.'
   if(['ESC-3-01','ESC-3-03','ESC-3-09'].includes(p.id)&&/me quedo|(?:seguir|sigamos|siguieramos|continuar) (?:hablando|charlando)|le hago compania/.test(q)
      && !/no (?:puedo|me quedo)|no quiere/.test(q))return 'Sí, por favor. Me hace bien que me escuche.'
   if(id==='ESC-1-02'){
     if(/(?:esta|encuentra|cayo) (?:usted )?en (?:la )?cocina/.test(q))return 'No, en el baño. Sigo en el suelo.'
     if(/que .*mas (?:le )?(?:molesta|duele)|donde .*mas dolor/.test(q))return 'La cadera. Me duele mucho al moverme.'
   }
   if(id==='ESC-1-06'&&/cuesta (?:mucho )?hablar|dificultad para hablar/.test(q))return /si o no/.test(q)?'Sí…':'Sí… solo unas palabras.'
   if(id==='ESC-2-02'){
     if(/(?:\bha |habia )(?:dado (?:ya )?(?:el )?parte|avisado|llamado)|dio parte/.test(q)&&!/hemos|le han|le he|usted me|he avisado|he llamado|me ha|le ha|han llamado|quien ha/.test(q))return 'No, yo no he avisado a ningún otro servicio.'
     if(/afectad|hay (?:alguien|mas gente)|otros vecinos/.test(q))return 'No sé si hay alguien más afectado.'
     if(/(?:de donde|origen|donde (?:empezo|se origino))/.test(q))return 'No sé de dónde sale el humo.'
   }
   if(id==='ESC-2-07'){
     if(/juego (?:de llaves|extra)|otras llaves/.test(q))return 'Otra persona suele tener una copia. Yo he perdido las mías.'
     if(/(?:hablar|contactar|comunicar).*?(?:esa persona|con ella|con el|tiene la copia)|(?:le )?ha contestado/.test(q)&&/copia|llaves|contesta/.test(reciente(a)))return 'No, no me contesta.'
     if(/en que (?:sitio|lugar)|donde (?:se ha quedado|se encuentra|esta usted)/.test(q))return 'Estoy en el portal de casa.'
   }
   if(id==='ESC-4-01'){
     if(/proposito|queriendo|involuntari|se le (?:escapo|ha escapado)|intencion/.test(q))return 'Se me escapó, fue sin querer.'
     if(/hecho dano|se (?:ha )?lastim|se (?:ha )?herido/.test(q))return 'No, estoy bien, gracias.'
   }
   if(id==='ESC-5-01'&&/lleva puesto|lleva encima|de la pared|lleva consigo/.test(q))return 'El que llevo puesto, el pulsador.'
   if(id==='ESC-6-01'){
     if(/tiene compania|esta (?:usted )?acompanada|hay alguien (?:ahi|en casa)/.test(q))return 'Ahora estoy sola. Elena viene esta tarde.'
     if(/(?:como|que tal).*(?:cadera|dolor)/.test(q))return 'Me sigue molestando igual que ayer.'
   }
   if(id==='ESC-6-04'){
     if(/quien.*(?:atendio|contesto|cogio|respondio)|(?:anterior|otra) llamada.*quien/.test(q))return 'No sé quién contestó antes.'
     if(/por donde|que (?:recorrido|ruta)|hasta donde/.test(q)&&/pase|salir|salido/.test(q+' '+reciente(a)))return 'No sabría decirle el recorrido exacto.'
   }
   if(id==='ESC-1-02'){
     if(/con quien (?:vive|convive|reside)|vive (?:usted )?(?:sola|con)|comparte (?:su )?(?:piso|casa|vivienda)|convive con/.test(q))return 'Vivo sola.'
     if(/(?:alguien|familiar|persona).*(?:lado|ahi|cerca|junto|presente|con usted)|hay alguien/.test(q))return 'Ahora mismo estoy sola.'
     if(/(?:telefono|numero|movil)/.test(q)&&!/(?:llamar|avisar|alcance|cerca|lejos)/.test(q)){
       if(/hija|elena/.test(q)||/^(?:¿?y |¿?su )/.test(q)&&/hija|elena/.test(reciente(a)))return 'El teléfono de mi hija lo tienen ustedes en mis datos.'
       if(/numero/.test(q))return 'No se lo puedo decir de memoria.'
     }
     if(/(?:si|cuando).*(?:no (?:consig|logr|contest|respond|localiz)|sin respuesta)/.test(q)&&/ella|elena|hija/.test(q))return 'Si no consigue hablar con mi hija, dígamelo, por favor.'
   }
   if(id==='ESC-1-01'||id==='ESC-1-02'){
     if(/en que (?:sitio|cuarto|estancia)|donde se halla/.test(q))return 'Estoy en el suelo del baño.'
   }
   if(id==='ESC-2-07'){
     if(/repuesto|duplicado|copia/.test(q))return 'La persona que tiene la copia no me contesta.'
     if(/entrar|interior|acceder/.test(q))return 'Sigo en el portal sin poder entrar.'
   }
   if(id==='ESC-6-03'&&/quien.*(?:verla|venir|visita|pasar)/.test(q))return 'Unos familiares, esta tarde.'
   if(id==='ESC-8-05'&&/primero|anterior|antes/.test(q)&&/senora|persona|habl|atend/.test(q))return 'Era mi vecina. Está aquí conmigo.'
   if(id==='ESC-8-08'&&/otra persona|junto a usted/.test(q))return 'Estoy con la persona que vive conmigo.'
   const fijo=/terminal|base|aparato fijo|sobremesa|comunicador/.test(q)
   const remoto=/pulsador|boton|colgante|pulsera|ucr|mando/.test(q)
   if(id==='ESC-5-01'){
     if(remoto||/pila|bateria/.test(q))return 'Es la batería del pulsador que llevo puesto.'
     if(fijo)return 'El terminal sigue conectado.'
   }
   if(id==='ESC-5-03'&&fijo)return 'Aunque me acerque al terminal se corta la voz.'
   if(id==='ESC-5-05'){
     if(/dormitorio|habitacion/.test(q))return 'En el dormitorio unas veces funciona y otras no.'
     if(fijo&&/cerca|arrim|pegad|junto|al lado/.test(q))return 'Junto al terminal funciona bien.'
   }
   if(id==='ESC-5-07'){
     if(/moj|agua|humed/.test(q))return 'Se mojó el pulsador. Ahora no responde.'
     if(/habl|comunic|oye/.test(q))return 'Estamos hablando por el terminal fijo.'
   }
   if(id==='ESC-6-10'&&/falla|llevarlo|ajust|abroch/.test(q))return 'Funciona. Lo difícil para mí es ponérmelo.'
 }
 // Respaldo del guion y de las respuestas libres que cambian de papel o
 // introducen una ubicación o parentesco que el caso no proporciona.
 function apoyo(a,p,q){
   if(p.id==='ESC-2-02'&&/que (?:ve|esta viendo|observa|distingue)|tiene a la vista/.test(q))return 'Veo humo en el rellano de mi planta.'
   if(p.id==='ESC-3-01'){
     if(/peor lleva|mas (?:le )?(?:pesa|cuesta)|mas dificil|mas duro/.test(q))return 'Lo peor es cuando anochece y estoy sola.'
     if(/desde cuando|cuanto (?:tiempo|hace)/.test(q))return 'No sabría decirle desde cuándo. Lo noto sobre todo al anochecer.'
   }
   if(p.id==='ESC-3-03'){
     if(/siento .*?(?:perdida|pareja)|pesame|le acompano en el sentimiento/.test(q))return 'Gracias… me cuesta hablar de ello.'
     if(/mas dificil|mas duro|peor lleva|mas (?:le )?(?:pesa|cuesta)/.test(q))return 'Estar en casa sin mi pareja. Hoy lo llevo especialmente mal.'
   }
   if(p.id==='ESC-5-01'){
     if(/que (?:aviso|mensaje)/.test(q))return 'Me sale un aviso de batería baja en el pulsador.'
     if(/desde cuando|cuanto (?:tiempo|hace)/.test(q))return 'No sé cuándo empezó el aviso.'
     if(/(?:hablar|hablando|conversar|comunicarnos)/.test(q))return 'Sí, le oigo por el terminal.'
   }
   if(p.id==='ESC-6-04'&&/que ha hecho|que hizo/.test(q))return 'Hoy he salido a pasear.'
   if(p.id==='ESC-6-04'&&/salir|salio|fuera de casa/.test(q))return 'Sí, he dado un paseo.'

   if(p.id==='ESC-6-04'&&/como|que tal|bienestar/.test(q))return 'Hoy he salido a pasear.'
   if(p.id==='ESC-6-09'&&/seguimiento|como|que tal/.test(q))return 'Ahora sí tengo tiempo para el seguimiento.'
   if(p.id==='ESC-6-01'&&/cadera|caida|dolor|molest/.test(q))return 'La cadera me sigue molestando igual que ayer.'
   if(['ESC-6-07','ESC-6-11'].includes(p.id)&&/vuelto|regres|domicilio|en casa/.test(q))return 'Sí, ya he vuelto a casa.'

   if(p.id==='ESC-1-02'){
     if(/animo|asust|miedo|emocional/.test(q))return 'Estoy asustada.'
     if(/elena/.test(q)&&/quien|parentesco|relacion/.test(q))return 'Elena es mi hija.'
   }
   if(p.id==='ESC-8-05'){
     if(/quien|echo una mano/.test(q))return 'Me ayudó mi vecina.'
     if(/ella|vecina/.test(q))return 'Está aquí conmigo.'
   }
   if(p.id==='ESC-3-06'){
     if(/con quien|pareja|familiar/.test(q))return 'Prefiero contarle primero lo ocurrido.'
     if(/explicar|contar|ritmo|escuchar/.test(q))return 'Sí, déjeme explicarle lo que pasó en casa.'
   }
   const texto=relatoPerfil.base(p)
   if(p.id==='ESC-6-03'&&/hora/.test(q))return texto
   const temas=[
     [/frecuencia|cuantas veces|repite|repetido/,/veces|repite|continuamente/],
     [/cuando|desde|momento|inici|empez|hora/,/anochec|tarde|manana|ayer|minutos|hora|noche|hoy|desde/],
     [/mejor|peor|evolu|igual que/,/peor|mejor|igual que/],
     [/origen|procedencia|proviene/,/donde viene|donde sale|origen/],
     [/lugar|sitio|ubicacion/,/vivienda|casa|portal|bano|cocina|pasillo|terraza/],
     [/sustitu|reemplaz|cambi/,/cambi|sustitu/]
   ]
   for(const [pregunta,hecho] of temas){
     if(!pregunta.test(q))continue
     const frase=texto.split(/(?<=[.!?])\s+/).find(s=>hecho.test(norm(s)))
     if(frase)return frase
   }
 }
 function fueraDePapel(p,r){
   const texto=norm(r)
   if(/centrarnos en como esta usted|como puedo ayudarle|le importa saber|¿y usted\?/.test(texto))return true
   if(p.id==='ESC-5-01'&&/telefono fijo|primera vez/.test(texto))return true
   if(p.id==='ESC-1-06'&&/peor|mejor|le cuesta|no puedo mas/.test(texto))return true
   if(p.id==='ESC-2-02'&&/no he visto|no hay nadie afectado|hay llamas/.test(texto))return true
   if(p.id==='ESC-6-01'&&/no he (?:tenido mas caidas|vuelto a caer)/.test(texto))return true
   if(/\bcuenteme\b|\ble (?:ocurre|pasa|sucede) varias veces|no consta en mi|antes de decidir si avisa a alguien/.test(texto))return true
   if(p.id==='ESC-8-05'&&/vecina.*(?:abajo|arriba|se ha quedado en casa)|en su casa/.test(texto))return true
   if(/(?:cuenteme|digame|expliqueme) (?:que (?:paso|ocurrio|le pasa)|como (?:paso|ocurrio|se siente))|le sucede varias veces|no he descubierto con quien/.test(texto))return true
   // La periodicidad de la agenda no describe los hábitos de la persona.
   if(p.id==='ESC-6-04'&&/cada (?:dia|semana|mes)|como siempre|todos los dias|que le pregunto antes|como de costumbre/.test(texto))return true
   if(p.id==='ESC-3-01'&&/\b(?:dias|semanas|meses|anos)\b|se apaga la luz|la luz se apaga|mas (?:seguido|a menudo|frecuente)|cada vez mas/.test(texto))return true
   if(p.id==='ESC-6-04'&&/cansad|descansad|clima|tiempo (?:ha|es|esta)|hace (?:sol|frio)/.test(texto))return true
   if(p.id==='ESC-6-09'&&/semana pasada|sin cambios/.test(texto))return true
   const conocidos=norm(p.facts+' '+relatoPerfil.base(p))
   const lugares=texto.match(/\b(?:salon|cocina|pasillo|terraza|dormitorio|bano|portal|rellano|comedor|garaje|jardin|parque)\b/g)||[]
   const familia=texto.match(/\bmi (?:pareja|marido|mujer|esposo|esposa|hijo|hija|madre|padre|hermano|hermana)\b/g)||[]
   return [...lugares,...familia.map(s=>s.slice(3))].some(x=>!conocidos.includes(x))
 }
 return {abierta,precisar,apoyo,fueraDePapel}
})()
